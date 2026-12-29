import { getTranslations, setRequestLocale } from "next-intl/server";
import { AdminInvoicesPanel } from "@/components/admin/AdminInvoicesPanel";
import type { Locale } from "@/i18n/routing";
import { requireRole } from "@/server/auth/session";
import { getAllInvoices } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function AdminInvoicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  await requireRole(["admin"], locale);
  const [tAdmin, invoices] = await Promise.all([
    getTranslations("Billing.admin"),
    getAllInvoices(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-heading text-brand-primary text-3xl font-bold">{tAdmin("title")}</h1>
        <p className="text-text-body mt-1 text-sm">{tAdmin("subtitle")}</p>
      </div>

      <div className="mt-8">
        <AdminInvoicesPanel invoices={invoices} />
      </div>
    </div>
  );
}
