"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { Calendar, CheckCircle2, Download, MessageCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgramIcon } from "@/components/ui/CountryFlag";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDayOfWeek } from "@/lib/format";
import type {
  Branch,
  ClassFormat,
  ClassSchedule,
  DeliveryMode,
  Program,
} from "@/lib/schemas/catalog";
import { getLocalizedText } from "@/lib/schemas/common";
import { bookTrialAction } from "@/server/actions/booking";
import type { BookTrialResultData, PrivateTrialSlotOption } from "@/server/services/booking";

interface TrialBookingWizardProps {
  programs: Program[];
  classes: ClassSchedule[];
  branches: Branch[];
  privateSlots: PrivateTrialSlotOption[];
  whatsappNumber: string;
  initialUser: {
    name: string;
    email: string;
    phone: string;
  } | null;
}

const TOTAL_STEPS = 6;

export function TrialBookingWizard({
  programs,
  classes,
  branches,
  privateSlots,
  whatsappNumber,
  initialUser,
}: TrialBookingWizardProps) {
  const locale = useLocale() as Locale;
  const searchParams = useSearchParams();
  const t = useTranslations("Booking");
  const tCommon = useTranslations("Common");

  // Resolve initial pre-filled values from URL params (e.g., from /jadwal, /tes-penempatan, /cabang)
  const initialClass = useMemo(() => {
    const clsId = searchParams.get("classId");
    return clsId ? (classes.find((c) => c.id === clsId) ?? null) : null;
  }, [classes, searchParams]);

  const initialProgramSlug =
    initialClass?.programSlug ?? searchParams.get("program") ?? programs[0]?.slug ?? "mandarin";

  const initialProgram = programs.find((p) => p.slug === initialProgramSlug) ?? programs[0];

  const [step, setStep] = useState<number>(() => {
    const s = Number(searchParams.get("step") ?? "1");
    return Number.isInteger(s) && s >= 1 && s <= TOTAL_STEPS ? s : 1;
  });

  const [programSlug, setProgramSlug] = useState<string>(initialProgramSlug);
  const [level, setLevel] = useState<string>(
    initialClass?.level ?? searchParams.get("level") ?? initialProgram?.levels[0] ?? "Beginner",
  );
  const [format, setFormat] = useState<ClassFormat>(() => {
    const f = searchParams.get("format");
    if (initialClass) return "group";
    if (f === "private" || f === "semi_private" || f === "group") return f;
    return "private";
  });
  const [delivery, setDelivery] = useState<DeliveryMode>(() => {
    const d = searchParams.get("delivery");
    if (initialClass) return initialClass.delivery;
    if (d === "online" || d === "offline" || d === "hybrid") return d;
    return searchParams.get("branch") ? "offline" : "online";
  });
  const [branchId, setBranchId] = useState<string | null>(
    initialClass?.branchId ?? searchParams.get("branch") ?? branches[0]?.id ?? null,
  );
  const [classId, setClassId] = useState<string | null>(initialClass?.id ?? null);
  const [preferredSlotIso, setPreferredSlotIso] = useState<string | null>(
    searchParams.get("slot") ?? privateSlots[0]?.iso ?? null,
  );

  const [learnerType, setLearnerType] = useState<"self" | "child">("self");
  const [studentName, setStudentName] = useState<string>(initialUser?.name ?? "");
  const [studentAge, setStudentAge] = useState<string>("18");
  const [learningGoal, setLearningGoal] = useState<string>("");

  const [contactName, setContactName] = useState<string>(initialUser?.name ?? "");
  const [contactEmail, setContactEmail] = useState<string>(initialUser?.email ?? "");
  const [contactPhone, setContactPhone] = useState<string>(initialUser?.phone ?? "");
  const [consent, setConsent] = useState<boolean>(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bookingResult, setBookingResult] = useState<BookTrialResultData | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedProgram = useMemo(
    () => programs.find((p) => p.slug === programSlug) ?? programs[0],
    [programs, programSlug],
  );

  const matchingGroupClasses = useMemo(() => {
    if (!selectedProgram) return [];
    return classes.filter((c) => c.programId === selectedProgram.id && c.status !== "closed");
  }, [classes, selectedProgram]);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === classId) ?? null,
    [classes, classId],
  );

  const selectedSlot = useMemo(
    () => privateSlots.find((s) => s.iso === preferredSlotIso) ?? null,
    [privateSlots, preferredSlotIso],
  );

  const hasMountedRef = useRef(false);

  // Sync wizard progress & key selections into URL search params on user changes
  // (skip initial mount so immediate link navigation away from /trial is never interrupted).
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (bookingResult) return;
    const url = new URL(window.location.href);
    if (!url.pathname.endsWith("/trial")) return;
    url.searchParams.set("step", String(step));
    url.searchParams.set("program", programSlug);
    url.searchParams.set("level", level);
    url.searchParams.set("format", format);
    url.searchParams.set("delivery", delivery);
    if (branchId && delivery !== "online") {
      url.searchParams.set("branch", branchId);
    } else {
      url.searchParams.delete("branch");
    }
    if (format === "group" && classId) {
      url.searchParams.set("classId", classId);
      url.searchParams.delete("slot");
    } else if (preferredSlotIso) {
      url.searchParams.set("slot", preferredSlotIso);
      url.searchParams.delete("classId");
    }
    window.history.replaceState(window.history.state, "", url.toString());
  }, [
    step,
    programSlug,
    level,
    format,
    delivery,
    branchId,
    classId,
    preferredSlotIso,
    bookingResult,
  ]);

  function handleSelectProgram(slug: string) {
    setProgramSlug(slug);
    const nextProgram = programs.find((p) => p.slug === slug);
    if (nextProgram) {
      setLevel(nextProgram.levels[0] ?? "Beginner");
      const firstOpenClass = classes.find(
        (c) => c.programId === nextProgram.id && c.seatsTaken < c.capacity,
      );
      setClassId(firstOpenClass?.id ?? null);
    }
  }

  function handleNext() {
    setErrorMsg(null);
    if (step === 3) {
      if (format === "group" && !classId) {
        setErrorMsg(t("noOpenGroupClasses"));
        return;
      }
      if (format !== "group" && !preferredSlotIso) {
        setErrorMsg(t("choosePrivateSlotLabel"));
        return;
      }
    }
    if (step === 4) {
      if (studentName.trim().length < 2) {
        setErrorMsg(t("studentNameLabel"));
        return;
      }
      const parsedAge = Number(studentAge);
      if (!Number.isInteger(parsedAge) || parsedAge < 4 || parsedAge > 99) {
        setErrorMsg(t("studentAgeLabel"));
        return;
      }
    }
    if (step === 5) {
      if (
        contactName.trim().length < 2 ||
        !contactEmail.includes("@") ||
        contactPhone.trim().length < 8
      ) {
        setErrorMsg(t("contactEmailLabel"));
        return;
      }
      if (!consent) {
        setErrorMsg(t("consentLabel"));
        return;
      }
    }
    setStep((prev) => Math.min(prev + 1, TOTAL_STEPS));
  }

  function handleBack() {
    setErrorMsg(null);
    setStep((prev) => Math.max(prev - 1, 1));
  }

  function handleSubmit() {
    setErrorMsg(null);
    startTransition(async () => {
      const result = await bookTrialAction({
        programSlug,
        level,
        format,
        delivery,
        branchId: delivery === "online" ? null : branchId,
        classId: format === "group" ? classId : null,
        tutorId: format === "group" ? (selectedClass?.tutorId ?? null) : null,
        preferredSlotIso: format === "group" ? null : preferredSlotIso,
        learnerType,
        studentName: studentName.trim(),
        studentAge: Number(studentAge),
        learningGoal: learningGoal.trim(),
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        consent,
        source: searchParams.get("source") ?? "website",
        locale,
      });

      if (!result.ok) {
        setErrorMsg(result.error.message);
        return;
      }

      setBookingResult(result.data);
    });
  }

  if (bookingResult) {
    const digitsOnly = whatsappNumber.replace(/\D/g, "") || "6281200000000";
    const waText = t("whatsappConfirmMessage", {
      ref: bookingResult.trial.id,
      student: bookingResult.trial.studentName,
      program: bookingResult.programName,
      level: bookingResult.trial.level,
      schedule: bookingResult.scheduleLabel,
    });
    const waUrl = `https://wa.me/${digitsOnly}?text=${encodeURIComponent(waText)}`;

    return (
      <Card data-testid="trial-success" className="border-status-success/30 bg-white">
        <CardHeader className="space-y-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 text-[#14532D]" aria-hidden="true" />
            <div>
              <Badge variant="success">{bookingResult.trial.status}</Badge>
              <h2 className="font-heading text-brand-primary mt-1 text-2xl font-bold">
                {t("successTitle")}
              </h2>
            </div>
          </div>
          <p className="text-text-body text-sm">{t("successSubtitle")}</p>
        </CardHeader>
        <CardContent className="space-y-6">
          <dl className="border-border bg-surface-tint/70 grid gap-4 rounded-xl border p-5 sm:grid-cols-2">
            <div>
              <dt className="text-brand-primary text-xs font-bold uppercase">
                {t("bookingRefLabel")}
              </dt>
              <dd
                className="text-text-strong mt-1 font-mono text-sm font-bold"
                data-testid="booking-ref"
              >
                {bookingResult.trial.id}
              </dd>
            </div>
            <div>
              <dt className="text-brand-primary text-xs font-bold uppercase">{t("step1")}</dt>
              <dd className="text-text-strong mt-1 text-sm font-semibold">
                {bookingResult.programName} ({bookingResult.trial.level})
              </dd>
            </div>
            <div>
              <dt className="text-brand-primary text-xs font-bold uppercase">{t("step3")}</dt>
              <dd className="text-text-strong mt-1 text-sm font-semibold">
                {bookingResult.scheduleLabel}
              </dd>
            </div>
            <div>
              <dt className="text-brand-primary text-xs font-bold uppercase">{t("step4")}</dt>
              <dd className="text-text-strong mt-1 text-sm font-semibold">
                {bookingResult.trial.studentName} ({bookingResult.trial.studentAge})
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-3">
            <Button asChild className="bg-[#15803D] text-white hover:bg-[#166534]">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="trial-whatsapp-confirm"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {t("confirmWhatsAppButton")}
              </a>
            </Button>

            <Button variant="outline" asChild>
              <a
                href={bookingResult.icsDownloadPath}
                download={`courselab-trial-${bookingResult.trial.id}.ics`}
                data-testid="trial-ics-download"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {t("downloadIcsButton")}
              </a>
            </Button>

            <Button
              variant="ghost"
              type="button"
              onClick={() => {
                setBookingResult(null);
                setStep(1);
              }}
            >
              {t("bookAnother")}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const stepLabels = [t("step1"), t("step2"), t("step3"), t("step4"), t("step5"), t("step6")];

  const progressPercent = Math.round((step / TOTAL_STEPS) * 100);

  return (
    <Card>
      <CardHeader className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="secondary" data-testid="wizard-step-badge">
            {t("stepIndicator", { current: step, total: TOTAL_STEPS })}
          </Badge>
          <span className="text-brand-primary text-xs font-semibold">{stepLabels[step - 1]}</span>
        </div>

        {/* Progress Bar */}
        <div className="bg-surface-muted h-2 w-full overflow-hidden rounded-full">
          <div
            className="bg-brand-primary h-full rounded-full transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <ol className="hidden grid-cols-6 gap-2 text-center text-xs sm:grid">
          {stepLabels.map((label, idx) => {
            const num = idx + 1;
            const active = num === step;
            const done = num < step;
            return (
              <li
                key={label}
                className={
                  active
                    ? "text-brand-primary font-bold"
                    : done
                      ? "font-medium text-[#14532D]"
                      : "text-muted-foreground"
                }
              >
                {num}. {label}
              </li>
            );
          })}
        </ol>
      </CardHeader>

      <CardContent className="space-y-6">
        {errorMsg && (
          <div
            role="alert"
            data-testid="wizard-error"
            className="border-brand-secondary/30 bg-brand-secondary/10 text-brand-secondary-dark rounded-lg border px-4 py-3 text-sm font-medium"
          >
            {errorMsg}
          </div>
        )}

        {/* STEP 1: Program & Level */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <p className="text-text-strong text-sm font-bold">{t("chooseProgramLabel")}</p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {programs.map((program) => {
                  const selected = program.slug === programSlug;
                  return (
                    <button
                      key={program.id}
                      type="button"
                      onClick={() => handleSelectProgram(program.slug)}
                      aria-pressed={selected}
                      data-testid={`program-option-${program.slug}`}
                      className={
                        selected
                          ? "border-brand-primary bg-surface-tint flex min-h-14 cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left"
                          : "border-border hover:bg-surface-tint/40 flex min-h-14 cursor-pointer items-center gap-2.5 rounded-xl border bg-white px-3.5 py-2.5 text-left"
                      }
                    >
                      <ProgramIcon
                        slug={program.slug}
                        category={program.category}
                        flagEmoji={program.flagEmoji}
                        size="sm"
                      />
                      <span className="text-text-strong text-sm font-semibold">
                        {getLocalizedText(program.name, locale)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedProgram && (
              <div>
                <p className="text-text-strong text-sm font-bold">{t("chooseLevelLabel")}</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {selectedProgram.levels.map((lvl) => {
                    const selected = lvl === level;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setLevel(lvl)}
                        aria-pressed={selected}
                        className={
                          selected
                            ? "bg-brand-primary min-h-10 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-bold text-white"
                            : "border-border text-text-body hover:bg-surface-tint min-h-10 cursor-pointer rounded-lg border bg-white px-3.5 py-2 text-xs font-semibold"
                        }
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>

                {selectedProgram.category === "language" && (
                  <p className="mt-3 text-sm">
                    <Link
                      href={{
                        pathname: "/tes-penempatan",
                        query: { bahasa: selectedProgram.slug },
                      }}
                      className="text-brand-primary font-semibold underline"
                    >
                      {t("notSureLevelLink")}
                    </Link>
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 2: Format & Delivery */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <p className="text-text-strong text-sm font-bold">{t("chooseFormatLabel")}</p>
              <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
                {(["private", "semi_private", "group"] as ClassFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    aria-pressed={format === fmt}
                    data-testid={`format-option-${fmt}`}
                    className={
                      format === fmt
                        ? "border-brand-primary bg-surface-tint text-brand-primary min-h-12 cursor-pointer rounded-xl border-2 px-4 py-3 text-left text-sm font-bold"
                        : "border-border text-text-body hover:bg-surface-tint/40 min-h-12 cursor-pointer rounded-xl border bg-white px-4 py-3 text-left text-sm font-medium"
                    }
                  >
                    {tCommon(`formatLabels.${fmt}`)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-text-strong text-sm font-bold">{t("chooseDeliveryLabel")}</p>
              <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
                {(["online", "offline", "hybrid"] as DeliveryMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setDelivery(mode)}
                    aria-pressed={delivery === mode}
                    data-testid={`delivery-option-${mode}`}
                    className={
                      delivery === mode
                        ? "border-brand-primary bg-surface-tint text-brand-primary min-h-12 cursor-pointer rounded-xl border-2 px-4 py-3 text-left text-sm font-bold"
                        : "border-border text-text-body hover:bg-surface-tint/40 min-h-12 cursor-pointer rounded-xl border bg-white px-4 py-3 text-left text-sm font-medium"
                    }
                  >
                    {tCommon(`deliveryLabels.${mode}`)}
                  </button>
                ))}
              </div>
            </div>

            {delivery !== "online" && (
              <div>
                <p className="text-text-strong text-sm font-bold">{t("chooseBranchLabel")}</p>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
                  {branches.map((branch) => (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => setBranchId(branch.id)}
                      aria-pressed={branchId === branch.id}
                      className={
                        branchId === branch.id
                          ? "border-brand-primary bg-surface-tint cursor-pointer rounded-xl border-2 p-3.5 text-left"
                          : "border-border hover:bg-surface-tint/40 cursor-pointer rounded-xl border bg-white p-3.5 text-left"
                      }
                    >
                      <p className="text-brand-primary text-sm font-bold">
                        {getLocalizedText(branch.name, locale)}
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs">{branch.city}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Schedule */}
        {step === 3 && (
          <div className="space-y-4">
            {format === "group" ? (
              <div>
                <p className="text-text-strong text-sm font-bold">{t("chooseGroupClassLabel")}</p>
                {matchingGroupClasses.length === 0 ? (
                  <p className="border-border bg-surface-muted/40 text-text-body mt-3 rounded-lg border p-4 text-sm">
                    {t("noOpenGroupClasses")}
                  </p>
                ) : (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {matchingGroupClasses.map((cls) => {
                      const remaining = Math.max(cls.capacity - cls.seatsTaken, 0);
                      const disabled = remaining === 0;
                      const selected = classId === cls.id;
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => setClassId(cls.id)}
                          aria-pressed={selected}
                          data-testid={`class-option-${cls.id}`}
                          className={
                            selected
                              ? "border-brand-primary bg-surface-tint cursor-pointer rounded-xl border-2 p-4 text-left"
                              : "border-border hover:bg-surface-tint/40 cursor-pointer rounded-xl border bg-white p-4 text-left disabled:cursor-not-allowed disabled:opacity-50"
                          }
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-heading text-text-strong text-base font-bold">
                              {cls.level}
                            </span>
                            <Badge variant={remaining > 0 ? "success" : "accent"}>
                              {remaining > 0
                                ? tCommon("seatsAvailable", { count: remaining })
                                : tCommon("seatsFull")}
                            </Badge>
                          </div>
                          <p className="text-text-body mt-1.5 text-sm">
                            {formatDayOfWeek(cls.dayOfWeek, locale)} • {cls.startTime}–{cls.endTime}{" "}
                            WIB
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <p className="text-text-strong text-sm font-bold">{t("choosePrivateSlotLabel")}</p>
                <div className="mt-3 grid max-h-72 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                  {privateSlots.slice(0, 18).map((slot, index) => {
                    const selected = preferredSlotIso === slot.iso;
                    return (
                      <button
                        key={slot.iso}
                        type="button"
                        onClick={() => setPreferredSlotIso(slot.iso)}
                        aria-pressed={selected}
                        data-testid={`slot-option-${index}`}
                        className={
                          selected
                            ? "border-brand-primary bg-surface-tint text-brand-primary flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-xs font-bold"
                            : "border-border text-text-body hover:bg-surface-tint/40 flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border bg-white px-3 py-2.5 text-left text-xs font-medium"
                        }
                      >
                        <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{locale === "id" ? slot.dateLabelId : slot.dateLabelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: Student Details */}
        {step === 4 && (
          <div className="space-y-4">
            <fieldset>
              <legend className="text-text-strong text-sm font-bold">
                {t("learnerTypeLabel")}
              </legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setLearnerType("self")}
                  aria-pressed={learnerType === "self"}
                  className={
                    learnerType === "self"
                      ? "border-brand-primary bg-surface-tint text-brand-primary min-h-12 cursor-pointer rounded-xl border-2 px-4 py-3 text-left text-sm font-bold"
                      : "border-border text-text-body min-h-12 cursor-pointer rounded-xl border bg-white px-4 py-3 text-left text-sm font-medium"
                  }
                >
                  {t("learnerSelf")}
                </button>
                <button
                  type="button"
                  onClick={() => setLearnerType("child")}
                  aria-pressed={learnerType === "child"}
                  className={
                    learnerType === "child"
                      ? "border-brand-primary bg-surface-tint text-brand-primary min-h-12 cursor-pointer rounded-xl border-2 px-4 py-3 text-left text-sm font-bold"
                      : "border-border text-text-body min-h-12 cursor-pointer rounded-xl border bg-white px-4 py-3 text-left text-sm font-medium"
                  }
                >
                  {t("learnerChild")}
                </button>
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="trial-student-name"
                  className="text-text-strong block text-sm font-medium"
                >
                  {t("studentNameLabel")}
                </label>
                <input
                  id="trial-student-name"
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder={t("studentNamePlaceholder")}
                  className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="trial-student-age"
                  className="text-text-strong block text-sm font-medium"
                >
                  {t("studentAgeLabel")}
                </label>
                <input
                  id="trial-student-age"
                  type="number"
                  min={4}
                  max={99}
                  value={studentAge}
                  onChange={(e) => setStudentAge(e.target.value)}
                  className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="trial-goal" className="text-text-strong block text-sm font-medium">
                {t("goalLabel")}
              </label>
              <textarea
                id="trial-goal"
                rows={3}
                value={learningGoal}
                onChange={(e) => setLearningGoal(e.target.value)}
                placeholder={t("goalPlaceholder")}
                className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* STEP 5: Contact & Account */}
        {step === 5 && (
          <div className="space-y-4">
            <div className="border-brand-primary/20 bg-surface-tint text-text-body rounded-lg border px-4 py-3 text-xs">
              {initialUser ? (
                <p className="text-brand-primary font-medium">
                  {t("signedInAs", { name: initialUser.name, email: initialUser.email })}
                </p>
              ) : (
                <p>
                  {t("guestHint")}{" "}
                  <Link href="/masuk" className="text-brand-primary font-bold underline">
                    {tCommon("login")}
                  </Link>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="trial-contact-name"
                className="text-text-strong block text-sm font-medium"
              >
                {t("contactNameLabel")}
              </label>
              <input
                id="trial-contact-name"
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="trial-contact-email"
                  className="text-text-strong block text-sm font-medium"
                >
                  {t("contactEmailLabel")}
                </label>
                <input
                  id="trial-contact-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="trial-contact-phone"
                  className="text-text-strong block text-sm font-medium"
                >
                  {t("contactPhoneLabel")}
                </label>
                <input
                  id="trial-contact-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="081234567890"
                  className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
                />
              </div>
            </div>

            <label className="text-text-body flex min-h-11 cursor-pointer items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="border-border accent-brand-primary mt-1 h-4 w-4 rounded"
              />
              <span>{t("consentLabel")}</span>
            </label>
          </div>
        )}

        {/* STEP 6: Summary & Confirm */}
        {step === 6 && (
          <div className="space-y-4">
            <CardTitle className="text-lg">{t("summaryTitle")}</CardTitle>
            <dl className="border-border bg-surface-tint/60 grid gap-3 rounded-xl border p-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-brand-primary text-xs font-bold uppercase">{t("step1")}</dt>
                <dd className="text-text-strong mt-1 font-semibold">
                  {selectedProgram ? getLocalizedText(selectedProgram.name, locale) : programSlug} •{" "}
                  {level}
                </dd>
              </div>
              <div>
                <dt className="text-brand-primary text-xs font-bold uppercase">{t("step2")}</dt>
                <dd className="text-text-strong mt-1 font-semibold">
                  {tCommon(`formatLabels.${format}`)} • {tCommon(`deliveryLabels.${delivery}`)}
                </dd>
              </div>
              <div>
                <dt className="text-brand-primary text-xs font-bold uppercase">{t("step3")}</dt>
                <dd className="text-text-strong mt-1 font-semibold">
                  {format === "group" && selectedClass
                    ? `${formatDayOfWeek(selectedClass.dayOfWeek, locale)} ${selectedClass.startTime}–${selectedClass.endTime} WIB`
                    : selectedSlot
                      ? locale === "id"
                        ? selectedSlot.dateLabelId
                        : selectedSlot.dateLabelEn
                      : "N/A"}
                </dd>
              </div>
              <div>
                <dt className="text-brand-primary text-xs font-bold uppercase">{t("step4")}</dt>
                <dd className="text-text-strong mt-1 font-semibold">
                  {studentName} ({studentAge})
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-brand-primary text-xs font-bold uppercase">{t("step5")}</dt>
                <dd className="text-text-strong mt-1 font-semibold">
                  {contactName} • {contactEmail} • {contactPhone}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="border-border flex items-center justify-between gap-3 border-t pt-5">
          <Button
            type="button"
            variant="outline"
            disabled={step === 1 || isPending}
            onClick={handleBack}
          >
            {t("backButton")}
          </Button>

          {step < TOTAL_STEPS ? (
            <Button type="button" onClick={handleNext} data-testid="wizard-next">
              {t("nextButton")}
            </Button>
          ) : (
            <Button
              type="button"
              variant="cta"
              disabled={isPending}
              onClick={handleSubmit}
              data-testid="wizard-submit"
            >
              {isPending ? t("submitting") : t("submitButton")}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
