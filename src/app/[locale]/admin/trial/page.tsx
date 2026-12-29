import { getTranslations, setRequestLocale } from "next-intl/server";
import { TrialPipelineBoard } from "@/components/admin/TrialPipelineBoard";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { type TrialStatus, TrialStatusSchema } from "@/lib/schemas/booking";
import { getLocalizedText } from "@/lib/schemas/common";
import { requireRole } from "@/server/auth/session";
import { getAllPrograms, getAllTrialBookings } from "@/server/repositories";

export const dynamic = "force-dynamic";

const PIPELINE_STATUSES: TrialStatus[] = ["NEW", "CONFIRMED", "ATTENDED", "CONVERTED", "LOST"];

export default async function AdminTrialsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  const { status } = await searchParams;
  setRequestLocale(locale);

  await requireRole(["admin"], locale);

  const parsedStatus = TrialStatusSchema.safeParse(status);
  const activeStatus = parsedStatus.success ? parsedStatus.data : undefined;

  const [t, allTrials, programs] = await Promise.all([
    getTranslations("AdminTrials"),
    getAllTrialBookings(),
    getAllPrograms(),
  ]);

  const visibleTrials = activeStatus
    ? allTrials.filter((item) => item.status === activeStatus)
    : allTrials;

  const programNames = Object.fromEntries(
    programs.map((p) => [p.slug, getLocalizedText(p.name, locale)]),
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-brand-primary text-3xl font-bold">{t("title")}</h1>
          <p className="text-text-body mt-1 text-sm">{t("subtitle")}</p>
        </div>
      </div>

      {/* Pipeline Status Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        <Button variant={!activeStatus ? "default" : "outline"} size="sm" asChild>
          <Link href="/admin/trial">
            {t("allStatuses")} ({allTrials.length})
          </Link>
        </Button>
        {PIPELINE_STATUSES.map((st) => {
          const count = allTrials.filter((item) => item.status === st).length;
          return (
            <Button
              key={st}
              variant={activeStatus === st ? "default" : "outline"}
              size="sm"
              asChild
            >
              <Link href={{ pathname: "/admin/trial", query: { status: st } }}>
                {t(`statuses.${st}`)} ({count})
              </Link>
            </Button>
          );
        })}
      </div>

      <div className="mt-8">
        <TrialPipelineBoard trials={visibleTrials} programNames={programNames} />
      </div>
    </div>
  );
}
