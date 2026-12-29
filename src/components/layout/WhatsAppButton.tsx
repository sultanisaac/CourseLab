import { getTranslations } from "next-intl/server";
import { WhatsAppButtonClient } from "./WhatsAppButtonClient";

export async function WhatsAppButton() {
  const t = await getTranslations("WhatsApp");
  const rawNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "6281200000000";
  const digitsOnly = rawNumber.replace(/\D/g, "") || "6281200000000";
  const href = `https://wa.me/${digitsOnly}?text=${encodeURIComponent(t("prefillMessage"))}`;

  return <WhatsAppButtonClient href={href} buttonLabel={t("buttonLabel")} tooltip={t("tooltip")} />;
}
