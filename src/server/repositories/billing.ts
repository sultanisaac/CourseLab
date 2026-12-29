import {
  type BillingAuditEntry,
  BillingAuditEntrySchema,
  type Enrollment,
  EnrollmentSchema,
  type Invoice,
  InvoiceSchema,
} from "@/lib/schemas/billing";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";

export async function upsertEnrollment(input: Enrollment): Promise<Enrollment> {
  const enrollment = EnrollmentSchema.parse(input);
  const redis = getRedis();

  await redis.set(redisKeys.enrollment(enrollment.id), enrollment);
  await redis.zadd(redisKeys.enrollmentsAll(), {
    score: -enrollment.createdAt,
    member: enrollment.id,
  });
  await redis.zadd(redisKeys.enrollmentsByUser(enrollment.payerUserId), {
    score: -enrollment.createdAt,
    member: enrollment.id,
  });

  return enrollment;
}

export async function getEnrollmentById(enrollmentId: string): Promise<Enrollment | null> {
  const raw = await getRedis().get(redisKeys.enrollment(enrollmentId));
  if (!raw) return null;
  return EnrollmentSchema.parse(raw);
}

export async function getEnrollmentsByUser(userId: string): Promise<Enrollment[]> {
  const redis = getRedis();
  const ids = await redis.zrange(redisKeys.enrollmentsByUser(userId), 0, -1);
  if (ids.length === 0) return [];
  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.enrollment(id))));
  return rows
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .map((r) => EnrollmentSchema.parse(r))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function getAllEnrollments(): Promise<Enrollment[]> {
  const redis = getRedis();
  const ids = await redis.zrange(redisKeys.enrollmentsAll(), 0, -1);
  if (ids.length === 0) return [];
  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.enrollment(id))));
  return rows
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .map((r) => EnrollmentSchema.parse(r))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function upsertInvoice(input: Invoice): Promise<Invoice> {
  const invoice = InvoiceSchema.parse(input);
  const redis = getRedis();

  await redis.set(redisKeys.invoice(invoice.id), invoice);
  await redis.zadd(redisKeys.invoicesAll(), {
    score: -invoice.createdAt,
    member: invoice.id,
  });
  await redis.zadd(redisKeys.invoicesByUser(invoice.payerUserId), {
    score: -invoice.createdAt,
    member: invoice.id,
  });
  await redis.set(
    redisKeys.invoiceByEnrollmentPeriod(invoice.enrollmentId, invoice.period),
    invoice.id,
  );
  if (invoice.xenditInvoiceId) {
    await redis.set(redisKeys.invoiceByXendit(invoice.xenditInvoiceId), invoice.id);
  }

  return invoice;
}

export async function getInvoiceById(invoiceId: string): Promise<Invoice | null> {
  const raw = await getRedis().get(redisKeys.invoice(invoiceId));
  if (!raw) return null;
  return InvoiceSchema.parse(raw);
}

export async function getInvoiceByXenditId(xenditId: string): Promise<Invoice | null> {
  const invoiceId = await getRedis().get<string>(redisKeys.invoiceByXendit(xenditId));
  if (!invoiceId) return null;
  return getInvoiceById(invoiceId);
}

export async function getInvoiceByEnrollmentPeriod(
  enrollmentId: string,
  period: string,
): Promise<Invoice | null> {
  const invoiceId = await getRedis().get<string>(
    redisKeys.invoiceByEnrollmentPeriod(enrollmentId, period),
  );
  if (!invoiceId) return null;
  return getInvoiceById(invoiceId);
}

export async function getInvoicesByUser(userId: string): Promise<Invoice[]> {
  const redis = getRedis();
  const ids = await redis.zrange(redisKeys.invoicesByUser(userId), 0, -1);
  if (ids.length === 0) return [];
  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.invoice(id))));
  return rows
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .map((r) => InvoiceSchema.parse(r))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function getAllInvoices(): Promise<Invoice[]> {
  const redis = getRedis();
  const ids = await redis.zrange(redisKeys.invoicesAll(), 0, -1);
  if (ids.length === 0) return [];
  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.invoice(id))));
  return rows
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .map((r) => InvoiceSchema.parse(r))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function recordBillingAudit(input: BillingAuditEntry): Promise<BillingAuditEntry> {
  const entry = BillingAuditEntrySchema.parse(input);
  const redis = getRedis();
  await redis.set(redisKeys.billingAuditLog(entry.id), entry);
  await redis.zadd(redisKeys.billingAuditAll(), {
    score: -entry.createdAt,
    member: entry.id,
  });
  return entry;
}
