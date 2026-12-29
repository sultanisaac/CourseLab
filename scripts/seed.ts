import { config } from "dotenv";
import bcrypt from "bcryptjs";
import { getUpstashCredentials } from "../src/server/redis";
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
} from "../src/server/seed-data";
import { SEED_PLACEMENT_QUIZZES } from "../src/server/placement-seed-data";
import {
  DEMO_ACCOUNTS_INFO,
  SEED_ANNOUNCEMENTS,
  SEED_ATTENDANCE,
  SEED_PROGRESS,
  SEED_STUDENTS,
} from "../src/server/portal-seed-data";
import {
  recordAttendance,
  saveAnnouncements,
  saveBusinessSettings,
  saveFaqs,
  saveTestimonials,
  upsertBlogPost,
  upsertBranch,
  upsertClass,
  upsertPackage,
  upsertPlacementQuiz,
  upsertProgram,
  upsertStudentProfile,
  upsertStudentProgress,
  upsertTutor,
  upsertUser,
} from "../src/server/repositories";

config({ path: ".env.local" });
config({ path: ".env" });

async function main() {
  const creds = getUpstashCredentials();
  if (creds) {
    console.log("Seeding live Upstash Redis...");
  } else {
    console.log(
      "No Upstash Redis credentials found in .env.local — running dry-run seed against in-memory store.",
    );
    console.log(
      "Tip: Add KV_REST_API_URL & KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN) to .env.local to seed live Upstash Redis.",
    );
  }

  for (const program of SEED_PROGRAMS) {
    await upsertProgram(program);
  }

  for (const pkg of SEED_PACKAGES) {
    await upsertPackage(pkg);
  }

  for (const branch of SEED_BRANCHES) {
    await upsertBranch(branch);
  }

  for (const tutor of SEED_TUTORS) {
    await upsertTutor(tutor);
  }

  for (const cls of SEED_CLASSES) {
    await upsertClass(cls);
  }

  await saveFaqs(SEED_FAQS);
  await saveTestimonials(SEED_TESTIMONIALS);
  for (const post of SEED_BLOG_POSTS) {
    await upsertBlogPost(post);
  }

  for (const quiz of SEED_PLACEMENT_QUIZZES) {
    await upsertPlacementQuiz(quiz);
  }

  await saveBusinessSettings(DEFAULT_BUSINESS_SETTINGS);

  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "CourseLabAdmin123!";
  const demoPassword = process.env.SEED_DEMO_PASSWORD ?? "CourseLabDemo123!";
  const [adminHash, demoHash] = await Promise.all([
    bcrypt.hash(adminPassword, 12),
    bcrypt.hash(demoPassword, 12),
  ]);

  for (const acct of DEMO_ACCOUNTS_INFO) {
    await upsertUser({
      id: acct.id,
      name: acct.name,
      email: acct.email,
      phone: acct.phone,
      passwordHash: acct.role === "admin" ? adminHash : demoHash,
      role: acct.role,
      preferredLocale: acct.preferredLocale,
      emailVerifiedAt: Date.now(),
      createdAt: Date.now(),
    });
  }

  for (const student of SEED_STUDENTS) {
    await upsertStudentProfile(student);
  }
  for (const progress of SEED_PROGRESS) {
    await upsertStudentProgress(progress);
  }
  for (const att of SEED_ATTENDANCE) {
    await recordAttendance(att);
  }
  await saveAnnouncements(SEED_ANNOUNCEMENTS);

  console.log("Seed complete:");
  console.log(`  - Programs: ${SEED_PROGRAMS.length} (7 languages + 5 Bimbel)`);
  console.log(`  - Packages: ${SEED_PACKAGES.length}`);
  console.log(`  - Group Classes: ${SEED_CLASSES.length}`);
  console.log(`  - Tutors: ${SEED_TUTORS.length}`);
  console.log(`  - Branches: ${SEED_BRANCHES.length}`);
  console.log(`  - FAQs: ${SEED_FAQS.length}`);
  console.log(`  - Testimonials: ${SEED_TESTIMONIALS.length}`);
  console.log(`  - Blog Posts: ${SEED_BLOG_POSTS.length}`);
  console.log(`  - Placement Quizzes: ${SEED_PLACEMENT_QUIZZES.length}`);
  console.log(
    `  - Demo Accounts: parent@courselab.id, student@courselab.id, tutor@courselab.id, admin@courselab.id`,
  );
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
