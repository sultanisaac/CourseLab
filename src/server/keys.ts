/**
 * Centralized Redis key builders. Never inline raw key strings in repositories or services.
 */
export const redisKeys = {
  // Users & Auth
  user: (userId: string) => `user:${userId}`,
  userByEmail: (email: string) => `user:email:${email.trim().toLowerCase()}`,
  userSessions: (userId: string) => `user:${userId}:sessions`,
  session: (sessionId: string) => `session:${sessionId}`,
  verifyToken: (token: string) => `token:verify:${token}`,
  resetToken: (token: string) => `token:reset:${token}`,

  // Students & Parents
  parentChildren: (userId: string) => `parent:${userId}:children`,
  student: (studentId: string) => `student:${studentId}`,
  studentByUser: (userId: string) => `student:user:${userId}`,
  studentsAll: () => `students:all`,

  // Programs & Packages
  program: (programId: string) => `program:${programId}`,
  programsAll: () => `programs:all`,
  programBySlug: (slug: string) => `program:slug:${slug.trim().toLowerCase()}`,
  package: (packageId: string) => `package:${packageId}`,
  packagesAll: () => `packages:all`,
  packagesByProgram: (programId: string) => `packages:by-program:${programId}`,

  // Classes & Sessions
  classItem: (classId: string) => `class:${classId}`,
  classesAll: () => `classes:all`,
  classEnrolled: (classId: string) => `class:${classId}:enrolled`,
  classSeats: (classId: string) => `class:${classId}:seats`,
  classesByProgram: (programId: string) => `classes:by-program:${programId}`,
  sessionOccurrence: (occId: string) => `session-occurrence:${occId}`,

  // Tutors & Availability
  tutor: (tutorId: string) => `tutor:${tutorId}`,
  tutorsAll: () => `tutors:all`,
  tutorBySlug: (slug: string) => `tutor:slug:${slug.trim().toLowerCase()}`,
  tutorAvailability: (tutorId: string) => `tutor:${tutorId}:availability`,

  // Bookings & Trials
  slotHold: (resourceId: string, datetimeIso: string) => `slot-hold:${resourceId}:${datetimeIso}`,
  slotBooked: (resourceId: string, datetimeIso: string) =>
    `slot-booked:${resourceId}:${datetimeIso}`,
  trial: (trialId: string) => `trial:${trialId}`,
  trialsAll: () => `trials:all`,
  trialsByStatus: (status: string) => `trials:by-status:${status}`,

  // Placement Test
  placementQuiz: (languageSlug: string) => `placement:quiz:${languageSlug.trim().toLowerCase()}`,
  placementSubmission: (id: string) => `placement:submission:${id}`,
  placementSubmissionsAll: () => `placement:submissions:all`,

  // Enrollments & Billing
  enrollment: (enrollmentId: string) => `enrollment:${enrollmentId}`,
  enrollmentsAll: () => `enrollments:all`,
  enrollmentsByUser: (userId: string) => `enrollments:by-user:${userId}`,
  invoice: (invoiceId: string) => `invoice:${invoiceId}`,
  invoicesAll: () => `invoices:all`,
  invoicesByUser: (userId: string) => `invoices:by-user:${userId}`,
  invoiceByXendit: (xenditId: string) => `invoice:xendit:${xenditId}`,
  invoiceByEnrollmentPeriod: (enrollmentId: string, period: string) =>
    `invoice:period:${enrollmentId}:${period}`,
  webhookProcessed: (eventId: string) => `webhook:processed:${eventId}`,
  billingAuditLog: (entryId: string) => `audit:billing:${entryId}`,
  billingAuditAll: () => `audit:billing:all`,

  // Progress & Reports
  attendance: (occId: string, studentId: string) => `attendance:${occId}:${studentId}`,
  attendanceByStudent: (studentId: string) => `attendance:student:${studentId}`,
  progress: (studentId: string, programId: string) => `progress:${studentId}:${programId}`,
  progressByStudent: (studentId: string) => `progress:student:${studentId}`,
  progressNotes: (studentId: string, programId: string) =>
    `progress:${studentId}:${programId}:notes`,
  report: (studentId: string, period: string) => `report:${studentId}:${period}`,
  rescheduleByUser: (userId: string) => `reschedule:user:${userId}`,
  announcementsAll: () => `content:announcements`,

  // CMS & Settings
  branch: (branchId: string) => `branch:${branchId}`,
  branchesAll: () => `branches:all`,
  faqContent: () => `content:faq`,
  testimonialsContent: () => `content:testimonials`,
  post: (slug: string) => `post:${slug.trim().toLowerCase()}`,
  postsAll: () => `posts:all`,
  contactInquiry: (id: string) => `contact:${id}`,
  contactInquiriesAll: () => `contacts:all`,
  businessSettings: () => `settings:business`,
  latestBackup: () => `backup:latest`,
  deletionRequests: () => `compliance:deletion-requests`,
} as const;
