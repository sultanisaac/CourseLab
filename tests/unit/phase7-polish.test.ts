import { beforeEach, describe, expect, it } from "vitest";
import { ensureDevSeeded, resetDevSeedStateForTesting } from "@/server/bootstrap";
import { InMemoryRedisStore, setRedisForTesting } from "@/server/redis";
import { generateSanitizedRedisBackup } from "@/server/services/backup";

describe("Phase 7 polish: sanitized Redis backup snapshot", () => {
  beforeEach(() => {
    setRedisForTesting(new InMemoryRedisStore());
    resetDevSeedStateForTesting();
  });

  it("generates a complete sanitized backup snapshot without password hashes or session secrets", async () => {
    await ensureDevSeeded();
    const snapshot = await generateSanitizedRedisBackup();

    expect(snapshot.metadata.id).toMatch(/^bkp-/);
    expect(snapshot.metadata.counts.programs).toBe(12);
    expect(snapshot.metadata.counts.classes).toBeGreaterThanOrEqual(10);
    expect(snapshot.metadata.counts.tutors).toBe(8);
    expect(snapshot.metadata.counts.students).toBeGreaterThanOrEqual(3);
    expect(snapshot.metadata.byteLength).toBeGreaterThan(1000);

    const serialized = JSON.stringify(snapshot);
    expect(serialized).not.toContain("passwordHash");
    expect(serialized).not.toContain("$2b$");
    expect(serialized).not.toContain("$2a$");
  });
});
