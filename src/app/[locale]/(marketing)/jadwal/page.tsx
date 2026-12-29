import type { Metadata } from "next";
import { Calendar, Clock, MapPin, User } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgramIcon } from "@/components/ui/CountryFlag";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDayOfWeek } from "@/lib/format";
import type { DeliveryMode } from "@/lib/schemas/catalog";
import { getLocalizedText } from "@/lib/schemas/common";
import { buildPageMetadata } from "@/lib/seo";
import { getAllBranches, getAllClasses, getAllPrograms, getAllTutors } from "@/server/repositories";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Pages.schedule" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("description"),
    pathId: "/jadwal",
    pathEn: "/schedule",
  });
}

interface ScheduleFilters {
  bahasa?: string;
  hari?: string;
  waktu?: string;
  mode?: string;
  cabang?: string;
}

function buildScheduleQuery(current: ScheduleFilters, updates: Partial<ScheduleFilters>) {
  const merged = { ...current, ...updates };
  const query: Record<string, string> = {};
  if (merged.bahasa) query.bahasa = merged.bahasa;
  if (merged.hari) query.hari = merged.hari;
  if (merged.waktu) query.waktu = merged.waktu;
  if (merged.mode) query.mode = merged.mode;
  if (merged.cabang) query.cabang = merged.cabang;
  return query;
}

function matchesTimeBucket(startTime: string, bucket: string): boolean {
  const hour = Number(startTime.split(":")[0] ?? "0");
  if (bucket === "morning") return hour < 12;
  if (bucket === "afternoon") return hour >= 12 && hour < 17;
  if (bucket === "evening") return hour >= 17;
  return true;
}

export default async function SchedulePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<ScheduleFilters>;
}) {
  const { locale } = (await params) as { locale: Locale };
  const filters = await searchParams;
  setRequestLocale(locale);

  const t = await getTranslations("Pages.schedule");
  const tCommon = await getTranslations("Common");

  const [allClasses, programs, branches, tutors] = await Promise.all([
    getAllClasses(),
    getAllPrograms({ activeOnly: true }),
    getAllBranches({ activeOnly: true }),
    getAllTutors({ activeOnly: true }),
  ]);

  const programMap = new Map(programs.map((p) => [p.id, p]));
  const branchMap = new Map(branches.map((b) => [b.id, b]));
  const tutorMap = new Map(tutors.map((tutor) => [tutor.id, tutor]));

  const filteredClasses = allClasses.filter((cls) => {
    if (filters.bahasa && cls.programSlug !== filters.bahasa) return false;
    if (filters.hari && String(cls.dayOfWeek) !== filters.hari) return false;
    if (filters.waktu && !matchesTimeBucket(cls.startTime, filters.waktu)) return false;
    if (filters.mode && cls.delivery !== (filters.mode as DeliveryMode)) return false;
    if (filters.cabang && cls.branchId !== filters.cabang) return false;
    return true;
  });

  const hasFilters = Boolean(
    filters.bahasa || filters.hari || filters.waktu || filters.mode || filters.cabang,
  );
  const days = [1, 2, 3, 4, 5, 6];
  const deliveryModes: DeliveryMode[] = ["online", "offline", "hybrid"];
  const timeBuckets = ["morning", "afternoon", "evening"] as const;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-heading text-brand-primary text-4xl font-bold">{t("title")}</h1>
          <p className="text-text-body mt-2 text-base">{t("description")}</p>
        </div>
        {filters.bahasa && (
          <Badge variant="default" data-testid="active-schedule-filter">
            {t("filterNotice", { filter: filters.bahasa })}
          </Badge>
        )}
      </div>

      {/* Filters */}
      <div className="border-border bg-surface-tint/60 mt-8 space-y-4 rounded-xl border p-5">
        {/* Program filter */}
        <div className="flex flex-wrap gap-2">
          <Button variant={!filters.bahasa ? "default" : "outline"} size="sm" asChild>
            <Link
              href={{
                pathname: "/jadwal",
                query: buildScheduleQuery(filters, { bahasa: undefined }),
              }}
            >
              {t("allLanguages")}
            </Link>
          </Button>
          {programs.map((p) => (
            <Button
              key={p.id}
              variant={filters.bahasa === p.slug ? "default" : "outline"}
              size="sm"
              asChild
            >
              <Link
                href={{
                  pathname: "/jadwal",
                  query: buildScheduleQuery(filters, { bahasa: p.slug }),
                }}
              >
                <ProgramIcon
                  slug={p.slug}
                  category={p.category}
                  flagEmoji={p.flagEmoji}
                  size="xs"
                />
                <span>{getLocalizedText(p.name, locale)}</span>
              </Link>
            </Button>
          ))}
        </div>

        {/* Day filter */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-brand-primary mr-1 text-xs font-bold tracking-wide uppercase">
            {t("filterDay")}:
          </span>
          <Button variant={!filters.hari ? "default" : "outline"} size="sm" asChild>
            <Link
              href={{
                pathname: "/jadwal",
                query: buildScheduleQuery(filters, { hari: undefined }),
              }}
            >
              {t("allDays")}
            </Link>
          </Button>
          {days.map((day) => (
            <Button
              key={day}
              variant={filters.hari === String(day) ? "default" : "outline"}
              size="sm"
              asChild
            >
              <Link
                href={{
                  pathname: "/jadwal",
                  query: buildScheduleQuery(filters, { hari: String(day) }),
                }}
              >
                {formatDayOfWeek(day, locale)}
              </Link>
            </Button>
          ))}
        </div>

        {/* Time & Delivery */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-brand-primary mr-1 text-xs font-bold tracking-wide uppercase">
            {t("filterTime")}:
          </span>
          <Button variant={!filters.waktu ? "default" : "outline"} size="sm" asChild>
            <Link
              href={{
                pathname: "/jadwal",
                query: buildScheduleQuery(filters, { waktu: undefined }),
              }}
            >
              {t("allTimes")}
            </Link>
          </Button>
          {timeBuckets.map((bucket) => (
            <Button
              key={bucket}
              variant={filters.waktu === bucket ? "default" : "outline"}
              size="sm"
              asChild
            >
              <Link
                href={{
                  pathname: "/jadwal",
                  query: buildScheduleQuery(filters, { waktu: bucket }),
                }}
              >
                {tCommon(`timeSlotLabels.${bucket}`)}
              </Link>
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-brand-primary mr-1 text-xs font-bold tracking-wide uppercase">
              {t("filterDelivery")}:
            </span>
            <Button variant={!filters.mode ? "default" : "outline"} size="sm" asChild>
              <Link
                href={{
                  pathname: "/jadwal",
                  query: buildScheduleQuery(filters, { mode: undefined }),
                }}
              >
                {t("allDelivery")}
              </Link>
            </Button>
            {deliveryModes.map((mode) => (
              <Button
                key={mode}
                variant={filters.mode === mode ? "default" : "outline"}
                size="sm"
                asChild
              >
                <Link href={{ pathname: "/jadwal", query: buildScheduleQuery(filters, { mode }) }}>
                  {tCommon(`deliveryLabels.${mode}`)}
                </Link>
              </Button>
            ))}

            <span className="text-brand-primary mr-1 ml-2 text-xs font-bold tracking-wide uppercase">
              {t("filterBranch")}:
            </span>
            <Button variant={!filters.cabang ? "default" : "outline"} size="sm" asChild>
              <Link
                href={{
                  pathname: "/jadwal",
                  query: buildScheduleQuery(filters, { cabang: undefined }),
                }}
              >
                {t("allBranches")}
              </Link>
            </Button>
            {branches.map((branch) => (
              <Button
                key={branch.id}
                variant={filters.cabang === branch.id ? "default" : "outline"}
                size="sm"
                asChild
              >
                <Link
                  href={{
                    pathname: "/jadwal",
                    query: buildScheduleQuery(filters, { cabang: branch.id }),
                  }}
                >
                  {branch.city}
                </Link>
              </Button>
            ))}
          </div>

          {hasFilters && (
            <Button variant="ghost" size="sm" asChild>
              <Link href="/jadwal">{tCommon("resetFilters")}</Link>
            </Button>
          )}
        </div>
      </div>

      <p className="text-muted-foreground mt-6 text-sm font-medium" data-testid="schedule-count">
        {t("resultCount", { count: filteredClasses.length })}
      </p>

      {filteredClasses.length === 0 ? (
        <Card className="mt-6 p-8 text-center">
          <h2 className="font-heading text-text-strong text-xl font-bold">
            {tCommon("noResultsTitle")}
          </h2>
          <p className="text-muted-foreground mt-2 text-sm">{tCommon("noResultsDesc")}</p>
          <div className="mt-5">
            <Button asChild>
              <Link href="/jadwal">{tCommon("resetFilters")}</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredClasses.map((cls) => {
            const program = programMap.get(cls.programId);
            const branch = cls.branchId ? branchMap.get(cls.branchId) : null;
            const tutor = tutorMap.get(cls.tutorId);
            const remainingSeats = Math.max(cls.capacity - cls.seatsTaken, 0);

            return (
              <Card key={cls.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary">
                      {program ? getLocalizedText(program.name, locale) : cls.programSlug}
                    </Badge>
                    <Badge variant={remainingSeats > 0 ? "success" : "accent"}>
                      {remainingSeats > 0
                        ? tCommon("seatsAvailable", { count: remainingSeats })
                        : tCommon("seatsFull")}
                    </Badge>
                  </div>
                  <CardTitle className="mt-2 text-lg">{cls.level}</CardTitle>
                </CardHeader>
                <CardContent className="text-text-body space-y-2 text-sm">
                  <p className="text-text-strong flex items-center gap-2 font-medium">
                    <Calendar className="text-brand-primary h-4 w-4" aria-hidden="true" />
                    <span>{formatDayOfWeek(cls.dayOfWeek, locale)}</span>
                    <Clock className="text-brand-primary ml-1 h-4 w-4" aria-hidden="true" />
                    <span>
                      {cls.startTime}–{cls.endTime} WIB
                    </span>
                  </p>
                  <p className="text-muted-foreground flex items-center gap-2">
                    <MapPin className="text-brand-primary h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {branch
                        ? getLocalizedText(branch.name, locale)
                        : tCommon("deliveryLabels.online")}
                    </span>
                  </p>
                  {tutor && (
                    <p className="text-muted-foreground flex items-center gap-2">
                      <User className="text-brand-primary h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t("tutorLabel", { name: tutor.name })}</span>
                    </p>
                  )}
                </CardContent>
                <CardFooter>
                  <Button variant="cta" size="sm" asChild className="w-full">
                    <Link href={{ pathname: "/trial", query: { classId: cls.id } }}>
                      {t("bookCta")}
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
