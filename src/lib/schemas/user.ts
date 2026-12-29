import { z } from "zod";
import { LocaleSchema } from "./common";

export const UserRoleSchema = z.enum(["parent", "student", "tutor", "admin"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const UserSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  passwordHash: z.string().min(1),
  role: UserRoleSchema,
  preferredLocale: LocaleSchema,
  emailVerifiedAt: z.number().int().nullable(),
  createdAt: z.number().int(),
});
export type User = z.infer<typeof UserSchema>;
