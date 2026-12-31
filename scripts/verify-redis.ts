import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" });

import { getAuthorizedStudentsForUser } from "../src/server/auth/authorize";
import { verifyPassword } from "../src/server/auth/password";
import { checkRateLimit } from "../src/server/auth/rate-limit";
import { getRedis, isUsingInMemoryRedis } from "../src/server/redis";
import {
  createSessionRecord,
  deleteSessionRecord,
  getSessionRecord,
} from "../src/server/repositories/sessions";
import {
  getAllAnnouncements,
  getAllBlogPosts,
  getAllBranches,
  getAllClasses,
  getAllFaqs,
  getAllPackages,
  getAllPrograms,
  getAllTestimonials,
  getAllTutors,
  getAttendanceByStudent,
  getBusinessSettings,
  getPlacementQuiz,
  getProgressByStudent,
  getTutorAvailability,
  getUserByEmail,
} from "../src/server/repositories";
import { generateSanitizedRedisBackup } from "../src/server/services/backup";

async function main() {
  if (isUsingInMemoryRedis()) {
    throw new Error("Expected live Upstash Redis, got in-memory fallback!");
  }
  const redis = getRedis();

  const [
    programs,
    packages,
    classes,
    tutors,
    branches,
    faqs,
    testimonials,
    posts,
    quizzes,
    settings,
    announcements,
  ] = await Promise.all([
    getAllPrograms(),
    getAllPackages(),
    getAllClasses(),
    getAllTutors(),
    getAllBranches(),
    getAllFaqs(),
    getAllTestimonials(),
    getAllBlogPosts(),
    Promise.all([
      getPlacementQuiz("mandarin"),
      getPlacementQuiz("japanese"),
      getPlacementQuiz("korean"),
    ]).then((list) => list.filter(Boolean)),
    getBusinessSettings(),
    getAllAnnouncements({ activeOnly: true }),
  ]);

  const [parent, student, tutor, admin] = await Promise.all([
    getUserByEmail("parent@courselab.id"),
    getUserByEmail("student@courselab.id"),
    getUserByEmail("tutor@courselab.id"),
    getUserByEmail("admin@courselab.id"),
  ]);
  if (!parent || !student || !tutor || !admin) {
    throw new Error("Missing seeded account(s) in Upstash!");
  }

  const [parentPwOk, adminPwOk] = await Promise.all([
    verifyPassword(process.env.SEED_DEMO_PASSWORD ?? "CourseLabDemo123!", parent.passwordHash),
    verifyPassword(process.env.SEED_ADMIN_PASSWORD ?? "CourseLabAdmin123!", admin.passwordHash),
  ]);
  if (!parentPwOk || !adminPwOk) {
    throw new Error("Seeded password hash verification failed!");
  }

  const sess = await createSessionRecord(parent, "upstash-smoke-test");
  const fetchedSess = await getSessionRecord(sess.id);
  if (!fetchedSess || fetchedSess.userId !== parent.id) {
    throw new Error("Session round-trip failed!");
  }
  await deleteSessionRecord(sess.id);

  const rl = await checkRateLimit("smoke", `upstash-verify-${Date.now()}`, 5, 60);
  if (!rl.allowed) {
    throw new Error("Upstash ratelimit unexpected block!");
  }

  const seatKey = `smoke:seats:${Date.now()}`;
  const r1 = await redis.reserveSeatAtomic(seatKey, 2);
  const r2 = await redis.reserveSeatAtomic(seatKey, 2);
  const r3 = await redis.reserveSeatAtomic(seatKey, 2);
  const r4 = await redis.releaseSeatAtomic(seatKey);
  await redis.del(seatKey);
  if (r1 !== 1 || r2 !== 2 || r3 !== -1 || r4 !== 1) {
    throw new Error(`Atomic Lua seat lock failed: ${JSON.stringify({ r1, r2, r3, r4 })}`);
  }

  const [parentChildren, studentOwn, alyaProg, alyaAtt, tutorAvail, backup] = await Promise.all([
    getAuthorizedStudentsForUser(parent),
    getAuthorizedStudentsForUser(student),
    getProgressByStudent("stu-alya"),
    getAttendanceByStudent("stu-alya"),
    getTutorAvailability(tutor.id),
    generateSanitizedRedisBackup(),
  ]);

  console.log(
    JSON.stringify(
      {
        storage: "upstash-redis",
        catalog: {
          programs: programs.length,
          packages: packages.length,
          classes: classes.length,
          tutors: tutors.length,
          branches: branches.length,
          faqs: faqs.length,
          testimonials: testimonials.length,
          posts: posts.length,
          quizzes: quizzes.length,
          announcements: announcements.length,
          billingDay: settings.billingDay,
        },
        accountsVerified: ["parent", "student", "tutor", "admin"],
        sessionRoundTrip: "OK",
        upstashRateLimit: "OK",
        atomicLuaSeatLock: { r1, r2, r3, r4 },
        portals: {
          parentChildren: parentChildren.map((s) => s.id),
          studentOwn: studentOwn.map((s) => s.id),
          alyaProgressCount: alyaProg.length,
          alyaAttendanceCount: alyaAtt.length,
          tutorAvailabilityBlocks: tutorAvail.blocks.length,
        },
        backupSnapshotId: backup.metadata.id,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
