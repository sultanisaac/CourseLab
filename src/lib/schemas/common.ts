import { z } from "zod";

export const LocaleSchema = z.enum(["id", "en"]);
export type Locale = z.infer<typeof LocaleSchema>;

export const LocalizedStringSchema = z.object({
  id: z.string().min(1),
  en: z.string().min(1),
});
export type LocalizedString = z.infer<typeof LocalizedStringSchema>;

export function getLocalizedText(value: LocalizedString, locale: Locale): string {
  return value[locale];
}

export type ActionError = {
  code: string;
  message: string;
};

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: ActionError };
