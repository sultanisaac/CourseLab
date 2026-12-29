import { isUsingInMemoryRedis } from "./redis";
import { hashPassword } from "./auth/password";
import {
  DEFAULT_BUSINESS_SETTINGS,
  SEED_BLOG_POSTS,
  SEED_BRANCHES,
  SEED_CLASSES,
  SEED_FAQS,
  SEED_PACKAGES,
  SEED_PROGRAMS,
  SEED_TESTIMONIALS,
  SEED_TUTORS,
} from "./seed-data";
import { upsertBranch } from "./repositories/branches";
import { upsertClass } from "./repositories/classes";
import { saveFaqs, saveTestimonials, upsertBlogPost } from "./repositories/cms";
import { upsertPlacementQuiz } from "./repositories/placement";
import {
  recordAttendance,
  saveAnnouncements,
  upsertStudentProfile,
  upsertStudentProgress,
} from "./repositories/portal";
import { upsertPackage, upsertProgram } from "./repositories/programs";
import { SEED_PLACEMENT_QUIZZES } from "./placement-seed-data";
import {
  DEMO_ACCOUNTS_INFO,
  SEED_ANNOUNCEMENTS,
  SEED_ATTENDANCE,
  SEED_PROGRESS,
  SEED_STUDENTS,
} from "./portal-seed-data";
import { saveBusinessSettings } from "./repositories/settings";
import { upsertTutor } from "./repositories/tutors";
import { upsertUser } from "./repositories/users";

const globalForBootstrap = globalThis as unknown as {
  __courselabMemorySeedPromise?: Promise<void>;
  __courselabPasswordHashCache?: Map<string, string>;
};

async function getCachedHash(password: string): Promise<string> {
  if (!globalForBootstrap.__courselabPasswordHashCache) {
    globalForBootstrap.__courselabPasswordHashCache = new Map();
  }
  const existing = globalForBootstrap.__courselabPasswordHashCache.get(password);
  if (existing) return existing;
  const computed = await hashPassword(password);
  globalForBootstrap.__courselabPasswordHashCache.set(password, computed);
  return computed;
}

/**
 * When running in local in-memory fallback mode (no Upstash keys configured yet),
 * automatically populate the sample catalog once so all data-driven pages render
 * realistic placeholder data out of the box.
 *
 * When connected to live Upstash Redis, this is a no-op; run `pnpm seed` explicitly.
 */
export async function ensureDevSeeded(): Promise<void> {
  if (!isUsingInMemoryRedis()) {
    return;
  }

  if (!globalForBootstrap.__courselabMemorySeedPromise) {
    globalForBootstrap.__courselabMemorySeedPromise = (async () => {
      await Promise.all([
        ...SEED_PROGRAMS.map((p) => upsertProgram(p)),
        ...SEED_PACKAGES.map((pkg) => upsertPackage(pkg)),
        ...SEED_BRANCHES.map((b) => upsertBranch(b)),
        ...SEED_TUTORS.map((t) => upsertTutor(t)),
        ...SEED_CLASSES.map((c) => upsertClass(c)),
        saveFaqs(SEED_FAQS),
        saveTestimonials(SEED_TESTIMONIALS),
        ...SEED_BLOG_POSTS.map((post) => upsertBlogPost(post)),
        ...SEED_PLACEMENT_QUIZZES.map((quiz) => upsertPlacementQuiz(quiz)),
        saveBusinessSettings(DEFAULT_BUSINESS_SETTINGS),
      ]);

      const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "CourseLabAdmin123!";
      const demoPassword = process.env.SEED_DEMO_PASSWORD ?? "CourseLabDemo123!";
      const [adminHash, demoHash] = await Promise.all([
        getCachedHash(adminPassword),
        getCachedHash(demoPassword),
      ]);

      await Promise.all([
        ...DEMO_ACCOUNTS_INFO.map((acct) =>
          upsertUser({
            id: acct.id,
            name: acct.name,
            email: acct.email,
            phone: acct.phone,
            passwordHash: acct.role === "admin" ? adminHash : demoHash,
            role: acct.role,
            preferredLocale: acct.preferredLocale,
            emailVerifiedAt: Date.now(),
            createdAt: Date.now(),
          }),
        ),
        ...SEED_STUDENTS.map((s) => upsertStudentProfile(s)),
        ...SEED_PROGRESS.map((p) => upsertStudentProgress(p)),
        ...SEED_ATTENDANCE.map((a) => recordAttendance(a)),
        saveAnnouncements(SEED_ANNOUNCEMENTS),
      ]);
    })();
  }

  await globalForBootstrap.__courselabMemorySeedPromise;
}

export function resetDevSeedStateForTesting(): void {
  globalForBootstrap.__courselabMemorySeedPromise = undefined;
}
