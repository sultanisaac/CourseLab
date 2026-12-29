import { Redis } from "@upstash/redis";

export interface RedisStore {
  get<T = unknown>(key: string): Promise<T | null>;
  set(key: string, value: unknown, options?: { ex?: number; nx?: boolean }): Promise<string | null>;
  del(...keys: string[]): Promise<number>;
  sadd(key: string, ...members: string[]): Promise<number>;
  smembers(key: string): Promise<string[]>;
  srem(key: string, ...members: string[]): Promise<number>;
  zadd(key: string, entry: { score: number; member: string }): Promise<number>;
  zrange(key: string, start: number, stop: number): Promise<string[]>;
  zrem(key: string, ...members: string[]): Promise<number>;
  incr(key: string): Promise<number>;
  decr(key: string): Promise<number>;
  /**
   * Atomically increments `seatKey` ONLY IF current seats < capacity.
   * Returns new seat count if reserved, or -1 if already full.
   * Uses a Redis Lua script on Upstash and an atomic synchronous check in-memory.
   */
  reserveSeatAtomic(seatKey: string, capacity: number): Promise<number>;
  /**
   * Atomically decrements `seatKey` without dropping below 0.
   */
  releaseSeatAtomic(seatKey: string): Promise<number>;
}

interface StoredValue {
  value: unknown;
  expiresAt?: number;
}

/**
 * In-memory Redis-compatible fallback for local development and unit/E2E tests
 * when Upstash credentials are not yet configured in .env.local.
 */
export class InMemoryRedisStore implements RedisStore {
  private readonly kv = new Map<string, StoredValue>();
  private readonly sets = new Map<string, Set<string>>();
  private readonly zsets = new Map<string, Map<string, number>>();

  private isExpired(entry: StoredValue | undefined): boolean {
    return entry?.expiresAt !== undefined && Date.now() >= entry.expiresAt;
  }

  async get<T = unknown>(key: string): Promise<T | null> {
    const entry = this.kv.get(key);
    if (!entry || this.isExpired(entry)) {
      if (entry) this.kv.delete(key);
      return null;
    }
    return structuredClone(entry.value) as T;
  }

  async set(
    key: string,
    value: unknown,
    options?: { ex?: number; nx?: boolean },
  ): Promise<string | null> {
    if (options?.nx) {
      const existing = this.kv.get(key);
      if (existing && !this.isExpired(existing)) {
        return null;
      }
    }
    const expiresAt = options?.ex !== undefined ? Date.now() + options.ex * 1000 : undefined;
    this.kv.set(key, { value: structuredClone(value), expiresAt });
    return "OK";
  }

  async del(...keys: string[]): Promise<number> {
    let deleted = 0;
    for (const key of keys) {
      if (this.kv.delete(key)) deleted += 1;
      if (this.sets.delete(key)) deleted += 1;
      if (this.zsets.delete(key)) deleted += 1;
    }
    return deleted;
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    let set = this.sets.get(key);
    if (!set) {
      set = new Set<string>();
      this.sets.set(key, set);
    }
    let added = 0;
    for (const member of members) {
      if (!set.has(member)) {
        set.add(member);
        added += 1;
      }
    }
    return added;
  }

  async smembers(key: string): Promise<string[]> {
    const set = this.sets.get(key);
    return set ? Array.from(set) : [];
  }

  async srem(key: string, ...members: string[]): Promise<number> {
    const set = this.sets.get(key);
    if (!set) return 0;
    let removed = 0;
    for (const member of members) {
      if (set.delete(member)) removed += 1;
    }
    return removed;
  }

  async zadd(key: string, entry: { score: number; member: string }): Promise<number> {
    let zset = this.zsets.get(key);
    if (!zset) {
      zset = new Map<string, number>();
      this.zsets.set(key, zset);
    }
    const isNew = !zset.has(entry.member);
    zset.set(entry.member, entry.score);
    return isNew ? 1 : 0;
  }

  async zrange(key: string, start: number, stop: number): Promise<string[]> {
    const zset = this.zsets.get(key);
    if (!zset) return [];
    const sorted = Array.from(zset.entries())
      .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
      .map(([member]) => member);

    const len = sorted.length;
    const normStart = start < 0 ? Math.max(len + start, 0) : start;
    const normStop = stop < 0 ? len + stop : stop;
    if (normStart > normStop || normStart >= len) return [];
    return sorted.slice(normStart, normStop + 1);
  }

  async zrem(key: string, ...members: string[]): Promise<number> {
    const zset = this.zsets.get(key);
    if (!zset) return 0;
    let removed = 0;
    for (const member of members) {
      if (zset.delete(member)) removed += 1;
    }
    return removed;
  }

  async incr(key: string): Promise<number> {
    const current = Number((await this.get<number | string>(key)) ?? 0);
    const next = current + 1;
    await this.set(key, next);
    return next;
  }

  async decr(key: string): Promise<number> {
    const current = Number((await this.get<number | string>(key)) ?? 0);
    const next = current - 1;
    await this.set(key, next);
    return next;
  }

  async reserveSeatAtomic(seatKey: string, capacity: number): Promise<number> {
    // Synchronous read-check-write inside single-threaded JS event loop: strictly atomic!
    const existing = this.kv.get(seatKey);
    const current = existing && !this.isExpired(existing) ? Number(existing.value) : 0;
    if (current >= capacity) {
      return -1;
    }
    const next = current + 1;
    this.kv.set(seatKey, { value: next });
    return next;
  }

  async releaseSeatAtomic(seatKey: string): Promise<number> {
    const existing = this.kv.get(seatKey);
    const current = existing && !this.isExpired(existing) ? Number(existing.value) : 0;
    const next = Math.max(current - 1, 0);
    this.kv.set(seatKey, { value: next });
    return next;
  }

  clear(): void {
    this.kv.clear();
    this.sets.clear();
    this.zsets.clear();
  }
}

function wrapUpstashClient(client: Redis): RedisStore {
  return {
    get: async <T = unknown>(key: string) => {
      const value = await client.get<T>(key);
      return value ?? null;
    },
    set: async (key: string, value: unknown, options?: { ex?: number; nx?: boolean }) => {
      if (options?.ex !== undefined && options?.nx) {
        const res = await client.set(key, value, { ex: options.ex, nx: true });
        return res === null ? null : String(res);
      }
      if (options?.ex !== undefined) {
        const res = await client.set(key, value, { ex: options.ex });
        return res === null ? null : String(res);
      }
      if (options?.nx) {
        const res = await client.set(key, value, { nx: true });
        return res === null ? null : String(res);
      }
      const res = await client.set(key, value);
      return res === null ? null : String(res);
    },
    del: (...keys: string[]) => client.del(...keys),
    sadd: async (key: string, ...members: string[]) => {
      if (members.length === 0) return 0;
      const [first, ...rest] = members;
      if (first === undefined) return 0;
      return client.sadd(key, first, ...rest);
    },
    smembers: (key: string) => client.smembers<string[]>(key),
    srem: async (key: string, ...members: string[]) => {
      if (members.length === 0) return 0;
      return client.srem(key, ...members);
    },
    zadd: async (key: string, entry: { score: number; member: string }) => {
      const res = await client.zadd(key, entry);
      return typeof res === "number" ? res : 0;
    },
    zrange: (key: string, start: number, stop: number) => client.zrange<string[]>(key, start, stop),
    zrem: async (key: string, ...members: string[]) => {
      if (members.length === 0) return 0;
      return client.zrem(key, ...members);
    },
    incr: (key: string) => client.incr(key),
    decr: (key: string) => client.decr(key),
    reserveSeatAtomic: async (seatKey: string, capacity: number) => {
      const lua = `
        local cur = tonumber(redis.call("GET", KEYS[1]) or "0")
        local cap = tonumber(ARGV[1])
        if cur >= cap then
          return -1
        end
        return redis.call("INCR", KEYS[1])
      `;
      const result = await client.eval(lua, [seatKey], [String(capacity)]);
      return Number(result);
    },
    releaseSeatAtomic: async (seatKey: string) => {
      const lua = `
        local cur = tonumber(redis.call("GET", KEYS[1]) or "0")
        if cur <= 0 then
          redis.call("SET", KEYS[1], "0")
          return 0
        end
        return redis.call("DECR", KEYS[1])
      `;
      const result = await client.eval(lua, [seatKey], []);
      return Number(result);
    },
  };
}

export function getUpstashCredentials(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return { url, token };
  }
  return null;
}

const globalForRedis = globalThis as unknown as {
  __courselabRedis?: RedisStore;
  __courselabUsingMemory?: boolean;
  __courselabMemorySeeded?: boolean;
};

export function isUsingInMemoryRedis(): boolean {
  if (globalForRedis.__courselabUsingMemory !== undefined) {
    return globalForRedis.__courselabUsingMemory;
  }
  return getUpstashCredentials() === null;
}

export function getRedis(): RedisStore {
  if (globalForRedis.__courselabRedis) {
    return globalForRedis.__courselabRedis;
  }

  const creds = getUpstashCredentials();
  if (creds) {
    const client = new Redis({ url: creds.url, token: creds.token });
    globalForRedis.__courselabRedis = wrapUpstashClient(client);
    globalForRedis.__courselabUsingMemory = false;
  } else {
    globalForRedis.__courselabRedis = new InMemoryRedisStore();
    globalForRedis.__courselabUsingMemory = true;
  }

  return globalForRedis.__courselabRedis;
}

/**
 * Replace the Redis client (primarily for isolated unit tests).
 */
export function setRedisForTesting(store: RedisStore, isMemory = true): void {
  globalForRedis.__courselabRedis = store;
  globalForRedis.__courselabUsingMemory = isMemory;
  globalForRedis.__courselabMemorySeeded = false;
}
