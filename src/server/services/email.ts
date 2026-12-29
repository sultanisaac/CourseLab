import type { Locale } from "@/i18n/routing";
import { getSiteUrl } from "@/lib/seo";

export interface EmailSendResult {
  deliveredVia: "resend" | "local-preview";
  /** Only populated in non-Vercel local environments when RESEND_API_KEY is not configured. */
  devPreviewUrl?: string;
}

export function isLocalEmailPreviewEnabled(): boolean {
  if (process.env.RESEND_API_KEY) return false;
  if (process.env.VERCEL === "1" && process.env.ENABLE_DEV_EMAIL_PREVIEW !== "true") {
    return false;
  }
  return true;
}

async function sendViaResend(params: {
  to: string;
  subject: string;
  html: string;
  attachments?: Array<{ filename: string; content: string }>;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;

  const from = process.env.EMAIL_FROM || "CourseLab <noreply@courselab.id>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      ...(params.attachments ? { attachments: params.attachments } : {}),
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("Resend email delivery failed:", res.status, body);
  }
}

export function buildVerifyEmailUrl(locale: Locale, token: string): string {
  const siteUrl = getSiteUrl();
  const path = locale === "id" ? "/id/verifikasi-email" : "/en/verify-email";
  return `${siteUrl}${path}?token=${encodeURIComponent(token)}`;
}

export function buildResetPasswordUrl(locale: Locale, token: string): string {
  const siteUrl = getSiteUrl();
  return `${siteUrl}/${locale}/reset-password?token=${encodeURIComponent(token)}`;
}

export async function sendVerificationEmail(params: {
  to: string;
  name: string;
  locale: Locale;
  token: string;
}): Promise<EmailSendResult> {
  const verifyUrl = buildVerifyEmailUrl(params.locale, params.token);
  const isEn = params.locale === "en";

  const subject = isEn
    ? "Verify your CourseLab email address"
    : "Verifikasi alamat email akun CourseLab Anda";

  const html = isEn
    ? `<div style="font-family:Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;color:#333;">
        <h1 style="color:#003A84;">Welcome to CourseLab, ${params.name}!</h1>
        <p>Please verify your email address within 24 hours to activate your CourseLab Portal account.</p>
        <p style="margin:24px 0;"><a href="${verifyUrl}" style="background:#D9202F;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;">Verify Email</a></p>
        <p style="font-size:12px;color:#666;">Or copy this link: ${verifyUrl}</p>
      </div>`
    : `<div style="font-family:Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;color:#333;">
        <h1 style="color:#003A84;">Selamat datang di CourseLab, ${params.name}!</h1>
        <p>Silakan verifikasi alamat email Anda dalam 24 jam untuk mengaktifkan akun Portal CourseLab.</p>
        <p style="margin:24px 0;"><a href="${verifyUrl}" style="background:#D9202F;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;">Verifikasi Email</a></p>
        <p style="font-size:12px;color:#666;">Atau salin tautan ini: ${verifyUrl}</p>
      </div>`;

  if (process.env.RESEND_API_KEY) {
    await sendViaResend({ to: params.to, subject, html });
    return { deliveredVia: "resend" };
  }

  console.info(`[CourseLab Email Preview] Verification link for ${params.to}: ${verifyUrl}`);
  return {
    deliveredVia: "local-preview",
    devPreviewUrl: isLocalEmailPreviewEnabled() ? verifyUrl : undefined,
  };
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  locale: Locale;
  token: string;
}): Promise<EmailSendResult> {
  const resetUrl = buildResetPasswordUrl(params.locale, params.token);
  const isEn = params.locale === "en";

  const subject = isEn
    ? "Reset your CourseLab password"
    : "Atur ulang kata sandi akun CourseLab Anda";

  const html = isEn
    ? `<div style="font-family:Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;color:#333;">
        <h1 style="color:#003A84;">Password Reset Request</h1>
        <p>Hi ${params.name}, click the button below within 1 hour to set a new password. All existing sessions will be logged out for security.</p>
        <p style="margin:24px 0;"><a href="${resetUrl}" style="background:#003A84;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;">Reset Password</a></p>
        <p style="font-size:12px;color:#666;">If you did not request this, you can safely ignore this email.</p>
      </div>`
    : `<div style="font-family:Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;color:#333;">
        <h1 style="color:#003A84;">Permintaan Reset Kata Sandi</h1>
        <p>Halo ${params.name}, klik tombol di bawah dalam 1 jam untuk membuat kata sandi baru. Semua sesi aktif lainnya akan dikeluarkan demi keamanan.</p>
        <p style="margin:24px 0;"><a href="${resetUrl}" style="background:#003A84;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;">Atur Ulang Kata Sandi</a></p>
        <p style="font-size:12px;color:#666;">Jika Anda tidak meminta reset ini, abaikan email ini.</p>
      </div>`;

  if (process.env.RESEND_API_KEY) {
    await sendViaResend({ to: params.to, subject, html });
    return { deliveredVia: "resend" };
  }

  console.info(`[CourseLab Email Preview] Password reset link for ${params.to}: ${resetUrl}`);
  return {
    deliveredVia: "local-preview",
    devPreviewUrl: isLocalEmailPreviewEnabled() ? resetUrl : undefined,
  };
}

export async function sendTrialConfirmationEmail(params: {
  to: string;
  contactName: string;
  studentName: string;
  programName: string;
  level: string;
  scheduleLabel: string;
  trialId: string;
  locale: Locale;
  icsContent: string;
}): Promise<EmailSendResult> {
  const isEn = params.locale === "en";
  const subject = isEn
    ? `Trial Class Confirmed: ${params.programName} (${params.level})`
    : `Konfirmasi Kelas Trial: ${params.programName} (${params.level})`;

  const html = isEn
    ? `<div style="font-family:Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;color:#333;">
        <h1 style="color:#003A84;">Your Trial Class is Booked!</h1>
        <p>Hi ${params.contactName}, we have reserved a trial seat for <strong>${params.studentName}</strong>.</p>
        <ul>
          <li><strong>Program:</strong> ${params.programName} (${params.level})</li>
          <li><strong>Schedule:</strong> ${params.scheduleLabel}</li>
          <li><strong>Booking Ref:</strong> ${params.trialId}</li>
        </ul>
        <p>A calendar invite (.ics) is attached. Our team will follow up via WhatsApp with your class link or branch details.</p>
      </div>`
    : `<div style="font-family:Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;color:#333;">
        <h1 style="color:#003A84;">Pemesanan Kelas Trial Berhasil!</h1>
        <p>Halo ${params.contactName}, kursi trial untuk <strong>${params.studentName}</strong> telah kami reservasi.</p>
        <ul>
          <li><strong>Program:</strong> ${params.programName} (${params.level})</li>
          <li><strong>Jadwal:</strong> ${params.scheduleLabel}</li>
          <li><strong>Kode Booking:</strong> ${params.trialId}</li>
        </ul>
        <p>Undangan kalender (.ics) terlampir. Tim kami akan menghubungi Anda melalui WhatsApp untuk konfirmasi detail kelas.</p>
      </div>`;

  if (process.env.RESEND_API_KEY) {
    await sendViaResend({
      to: params.to,
      subject,
      html,
      attachments: [
        {
          filename: `courselab-trial-${params.trialId}.ics`,
          content: Buffer.from(params.icsContent, "utf-8").toString("base64"),
        },
      ],
    });
    if (process.env.ADMIN_NOTIFICATION_EMAIL) {
      await sendViaResend({
        to: process.env.ADMIN_NOTIFICATION_EMAIL,
        subject: `[CourseLab Admin] New Trial Booking ${params.trialId}`,
        html: `<p>New trial booking by ${params.contactName} (${params.to}) for ${params.programName} (${params.level}) at ${params.scheduleLabel}.</p>`,
      });
    }
    return { deliveredVia: "resend" };
  }

  console.info(
    `[CourseLab Email Preview] Trial confirmation (${params.trialId}) for ${params.to}: ${params.programName} ${params.level} @ ${params.scheduleLabel}`,
  );
  return { deliveredVia: "local-preview" };
}

export async function sendTrialReminderEmail(params: {
  to: string;
  contactName: string;
  studentName: string;
  programName: string;
  scheduleLabel: string;
  windowLabel: "24h" | "2h";
  locale: Locale;
}): Promise<EmailSendResult> {
  const isEn = params.locale === "en";
  const subject = isEn
    ? `Reminder (${params.windowLabel}): ${params.programName} Trial Class`
    : `Pengingat (${params.windowLabel}): Kelas Trial ${params.programName}`;

  const html = isEn
    ? `<p>Hi ${params.contactName}, friendly reminder that ${params.studentName}'s ${params.programName} trial class starts at <strong>${params.scheduleLabel}</strong>.</p>`
    : `<p>Halo ${params.contactName}, pengingat ramah bahwa kelas trial ${params.programName} untuk ${params.studentName} akan dimulai pada <strong>${params.scheduleLabel}</strong>.</p>`;

  if (process.env.RESEND_API_KEY) {
    await sendViaResend({ to: params.to, subject, html });
    return { deliveredVia: "resend" };
  }

  console.info(
    `[CourseLab Email Preview] Trial ${params.windowLabel} reminder for ${params.to}: ${params.programName} @ ${params.scheduleLabel}`,
  );
  return { deliveredVia: "local-preview" };
}

export async function sendInvoiceEmail(params: {
  to: string;
  payerName: string;
  studentName: string;
  programName: string;
  period: string;
  amountFormatted: string;
  invoiceId: string;
  payUrl: string;
  locale: Locale;
  reminderTag?: string;
}): Promise<EmailSendResult> {
  const isEn = params.locale === "en";
  const prefix = params.reminderTag ? `[${params.reminderTag}] ` : "";
  const subject = isEn
    ? `${prefix}CourseLab Tuition Invoice (${params.period}): ${params.amountFormatted}`
    : `${prefix}Tagihan SPP CourseLab (${params.period}): ${params.amountFormatted}`;

  const html = isEn
    ? `<div style="font-family:Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;color:#333;">
        <h1 style="color:#003A84;">Monthly Tuition Invoice</h1>
        <p>Hi ${params.payerName}, your invoice for <strong>${params.studentName}</strong> (${params.programName}, ${params.period}) is ready.</p>
        <p><strong>Amount Due:</strong> ${params.amountFormatted}</p>
        <p style="margin:24px 0;"><a href="${params.payUrl}" style="background:#D9202F;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;">Pay Now</a></p>
      </div>`
    : `<div style="font-family:Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;color:#333;">
        <h1 style="color:#003A84;">Tagihan SPP Bulanan</h1>
        <p>Halo ${params.payerName}, tagihan untuk <strong>${params.studentName}</strong> (${params.programName}, ${params.period}) telah terbit.</p>
        <p><strong>Total Tagihan:</strong> ${params.amountFormatted}</p>
        <p style="margin:24px 0;"><a href="${params.payUrl}" style="background:#D9202F;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;">Bayar Sekarang</a></p>
      </div>`;

  if (process.env.RESEND_API_KEY) {
    await sendViaResend({ to: params.to, subject, html });
    return { deliveredVia: "resend" };
  }

  console.info(
    `[CourseLab Email Preview] Invoice ${params.invoiceId} (${params.reminderTag ?? "NEW"}) for ${params.to}: ${params.amountFormatted} -> ${params.payUrl}`,
  );
  return { deliveredVia: "local-preview" };
}

export async function sendPaymentReceiptEmail(params: {
  to: string;
  payerName: string;
  studentName: string;
  programName: string;
  period: string;
  amountFormatted: string;
  paymentMethod: string;
  invoiceId: string;
  locale: Locale;
}): Promise<EmailSendResult> {
  const isEn = params.locale === "en";
  const subject = isEn
    ? `Payment Receipt: CourseLab ${params.period} (${params.amountFormatted})`
    : `Kuitansi Pembayaran: CourseLab ${params.period} (${params.amountFormatted})`;

  const html = isEn
    ? `<div style="font-family:Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;color:#333;">
        <h1 style="color:#003A84;">Payment Received. Thank You!</h1>
        <p>Hi ${params.payerName}, we received your payment of <strong>${params.amountFormatted}</strong> via ${params.paymentMethod} for ${params.studentName} (${params.programName}, ${params.period}).</p>
        <p>You can download your official PDF receipt anytime inside your CourseLab Portal.</p>
      </div>`
    : `<div style="font-family:Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;color:#333;">
        <h1 style="color:#003A84;">Pembayaran Diterima. Terima Kasih!</h1>
        <p>Halo ${params.payerName}, pembayaran sebesar <strong>${params.amountFormatted}</strong> melalui ${params.paymentMethod} untuk ${params.studentName} (${params.programName}, ${params.period}) telah berhasil.</p>
        <p>Anda dapat mengunduh kuitansi PDF resmi kapan saja melalui Portal CourseLab.</p>
      </div>`;

  if (process.env.RESEND_API_KEY) {
    await sendViaResend({ to: params.to, subject, html });
    return { deliveredVia: "resend" };
  }

  console.info(
    `[CourseLab Email Preview] Receipt ${params.invoiceId} for ${params.to}: ${params.amountFormatted} via ${params.paymentMethod}`,
  );
  return { deliveredVia: "local-preview" };
}
