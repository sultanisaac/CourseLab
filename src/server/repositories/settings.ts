import { type BusinessSettings, BusinessSettingsSchema } from "@/lib/schemas/catalog";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";
import { ensureDevSeeded } from "../bootstrap";
import { DEFAULT_BUSINESS_SETTINGS } from "../seed-data";

export async function saveBusinessSettings(input: BusinessSettings): Promise<BusinessSettings> {
  const settings = BusinessSettingsSchema.parse(input);
  await getRedis().set(redisKeys.businessSettings(), settings);
  return settings;
}

export async function getBusinessSettings(): Promise<BusinessSettings> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.businessSettings());
  if (!raw) return DEFAULT_BUSINESS_SETTINGS;
  return BusinessSettingsSchema.parse(raw);
}
