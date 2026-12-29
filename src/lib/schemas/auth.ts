import { z } from "zod";
import { LocaleSchema } from "./common";
import { UserRoleSchema } from "./user";

export const INDONESIAN_PHONE_REGEX = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;

export function normalizeIndonesianPhone(raw: string): string {
  const cleaned = raw.replace(/[\s-]/g, "");
  if (cleaned.startsWith("+62")) return cleaned;
  if (cleaned.startsWith("62")) return `+${cleaned}`;
  if (cleaned.startsWith("0")) return `+62${cleaned.slice(1)}`;
  return cleaned;
}

export const StrongPasswordSchema = z
  .string()
  .min(8, "PASSWORD_TOO_SHORT")
  .max(128, "PASSWORD_TOO_LONG")
  .refine((val) => /[A-Za-z]/.test(val), "PASSWORD_NEEDS_LETTER")
  .refine((val) => /[0-9]/.test(val), "PASSWORD_NEEDS_NUMBER");

export const RegisterInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z
    .string()
    .trim()
    .email()
    .max(150)
    .transform((v) => v.toLowerCase()),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine((v) => INDONESIAN_PHONE_REGEX.test(v), "INVALID_PHONE")
    .transform(normalizeIndonesianPhone),
  password: StrongPasswordSchema,
  accountType: z.enum(["parent", "student"]),
  consent: z.literal(true),
  locale: LocaleSchema,
});
export type RegisterInput = z.infer<typeof RegisterInputSchema>;

export const LoginInputSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(150)
    .transform((v) => v.toLowerCase()),
  password: z.string().min(1).max(128),
  locale: LocaleSchema,
});
export type LoginInput = z.infer<typeof LoginInputSchema>;

export const ForgotPasswordInputSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(150)
    .transform((v) => v.toLowerCase()),
  locale: LocaleSchema,
});
export type ForgotPasswordInput = z.infer<typeof ForgotPasswordInputSchema>;

export const ResetPasswordInputSchema = z
  .object({
    token: z.string().trim().min(32).max(128),
    password: StrongPasswordSchema,
    confirmPassword: z.string().min(1),
    locale: LocaleSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "PASSWORD_MISMATCH",
    path: ["confirmPassword"],
  });
export type ResetPasswordInput = z.infer<typeof ResetPasswordInputSchema>;

export const ResendVerificationInputSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .max(150)
    .transform((v) => v.toLowerCase()),
  locale: LocaleSchema,
});
export type ResendVerificationInput = z.infer<typeof ResendVerificationInputSchema>;

export const SessionSchema = z.object({
  id: z.string().min(32),
  userId: z.string().min(1),
  role: UserRoleSchema,
  createdAt: z.number().int(),
  lastSeenAt: z.number().int(),
  userAgent: z.string(),
});
export type Session = z.infer<typeof SessionSchema>;
