import { redisKeys } from "../keys";
import { getRedis } from "../redis";
import {
  getAllAnnouncements,
  getAllBlogPosts,
  getAllBranches,
  getAllClasses,
  getAllEnrollments,
  getAllFaqs,
  getAllInvoices,
  getAllPackages,
  getAllPrograms,
  getAllStudents,
  getAllTestimonials,
  getAllTrialBookings,
  getAllTutors,
  getBusinessSettings,
} from "../repositories";

export interface BackupSnapshotMetadata {
  id: string;
  createdAtIso: string;
  counts: {
    programs: number;
    packages: number;
    classes: number;
    tutors: number;
    branches: number;
    students: number;
    trials: number;
    enrollments: number;
    invoices: number;
    faqs: number;
    testimonials: number;
    blogPosts: number;
    announcements: number;
  };
  byteLength: number;
  storedInBlob: boolean;
}

export interface BackupSnapshotPayload {
  metadata: BackupSnapshotMetadata;
  data: {
    settings: unknown;
    programs: unknown[];
    packages: unknown[];
    classes: unknown[];
    tutors: unknown[];
    branches: unknown[];
    students: unknown[];
    trials: unknown[];
    enrollments: unknown[];
    invoices: unknown[];
    faqs: unknown[];
    testimonials: unknown[];
    blogPosts: unknown[];
    announcements: unknown[];
  };
}

/**
 * Generates a sanitized JSON backup snapshot of CourseLab Redis collections.
 * Security rule: NEVER includes user password hashes, session tokens, or reset tokens.
 */
export async function generateSanitizedRedisBackup(): Promise<BackupSnapshotPayload> {
  const [
    settings,
    programs,
    packages,
    classes,
    tutors,
    branches,
    students,
    trials,
    enrollments,
    invoices,
    faqs,
    testimonials,
    blogPosts,
    announcements,
  ] = await Promise.all([
    getBusinessSettings(),
    getAllPrograms(),
    getAllPackages(),
    getAllClasses(),
    getAllTutors(),
    getAllBranches(),
    getAllStudents(),
    getAllTrialBookings(),
    getAllEnrollments(),
    getAllInvoices(),
    getAllFaqs(),
    getAllTestimonials(),
    getAllBlogPosts(),
    getAllAnnouncements(),
  ]);

  const data = {
    settings,
    programs,
    packages,
    classes,
    tutors,
    branches,
    students,
    trials,
    enrollments,
    invoices,
    faqs,
    testimonials,
    blogPosts,
    announcements,
  };

  const createdAtIso = new Date().toISOString();
  const id = `bkp-${createdAtIso.slice(0, 10)}-${Date.now()}`;
  const serialized = JSON.stringify(data);
  const metadata: BackupSnapshotMetadata = {
    id,
    createdAtIso,
    counts: {
      programs: programs.length,
      packages: packages.length,
      classes: classes.length,
      tutors: tutors.length,
      branches: branches.length,
      students: students.length,
      trials: trials.length,
      enrollments: enrollments.length,
      invoices: invoices.length,
      faqs: faqs.length,
      testimonials: testimonials.length,
      blogPosts: blogPosts.length,
      announcements: announcements.length,
    },
    byteLength: Buffer.byteLength(serialized, "utf8"),
    storedInBlob: false,
  };

  await getRedis().set(redisKeys.latestBackup(), metadata);
  return { metadata, data };
}
