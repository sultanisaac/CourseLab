import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryRedisStore, setRedisForTesting } from "@/server/redis";
import { resetDevSeedStateForTesting } from "@/server/bootstrap";
import {
  getAllClasses,
  getAllPrograms,
  getAllTutors,
  getClassById,
  getProgramBySlug,
  getProgramsByCategory,
  getUserByEmail,
  upsertPackage,
  upsertProgram,
  upsertUser,
} from "@/server/repositories";
import { SEED_PROGRAMS } from "@/server/seed-data";

describe("Redis repository layer", () => {
  beforeEach(() => {
    setRedisForTesting(new InMemoryRedisStore(), true);
    resetDevSeedStateForTesting();
  });

  it("bootstraps all 7 languages and 5 Bimbel programs in memory fallback mode", async () => {
    const languages = await getProgramsByCategory("language", { activeOnly: true });
    const bimbel = await getProgramsByCategory("bimbel", { activeOnly: true });
    const all = await getAllPrograms();

    expect(languages).toHaveLength(7);
    expect(bimbel).toHaveLength(5);
    expect(all).toHaveLength(12);

    const korean = await getProgramBySlug("korean");
    expect(korean?.name.en).toBe("Korean");
    expect(korean?.name.id).toBe("Bahasa Korea");
  });

  it("reads seeded classes and tutors cleanly", async () => {
    const classes = await getAllClasses();
    const tutors = await getAllTutors();

    expect(classes.length).toBeGreaterThanOrEqual(10);
    expect(tutors).toHaveLength(8);

    const first = classes[0];
    expect(first).toBeDefined();
    if (first) {
      const reloaded = await getClassById(first.id);
      expect(reloaded?.id).toBe(first.id);
      expect(reloaded?.seatsTaken).toBe(first.seatsTaken);
    }
  });

  it("stores and retrieves users by case-insensitive email", async () => {
    await upsertUser({
      id: "user-test-1",
      name: "Budi Parent",
      email: "Budi.Parent@Example.com",
      phone: "+6281234567890",
      passwordHash: "$2b$12$fakehashplaceholdervalue1234567890",
      role: "parent",
      preferredLocale: "id",
      emailVerifiedAt: null,
      createdAt: Date.now(),
    });

    const found = await getUserByEmail("budi.parent@example.com");
    expect(found?.id).toBe("user-test-1");
    expect(found?.email).toBe("budi.parent@example.com");
  });

  it("validates entities with Zod and rejects non-integer IDR amounts", async () => {
    await expect(
      upsertPackage({
        id: "pkg-invalid",
        programId: "prog-mandarin",
        format: "group",
        sessionsPerMonth: 8,
        durationMin: 90,
        priceMonthly: 850_000.5, // invalid float IDR
        name: { id: "Test", en: "Test" },
        description: { id: "Desc", en: "Desc" },
        featured: false,
        active: true,
      }),
    ).rejects.toThrow();

    const sample = SEED_PROGRAMS[0];
    expect(sample).toBeDefined();
    if (sample) {
      const saved = await upsertProgram(sample);
      expect(saved.slug).toBe("mandarin");
    }
  });
});
