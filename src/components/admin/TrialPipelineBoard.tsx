"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatJakartaDateTime } from "@/lib/format";
import type { TrialBooking, TrialStatus } from "@/lib/schemas/booking";
import { updateTrialStatusAction } from "@/server/actions/booking";

const STATUSES: TrialStatus[] = ["NEW", "CONFIRMED", "ATTENDED", "CONVERTED", "LOST"];

interface TrialPipelineCardProps {
  trial: TrialBooking;
  programName: string;
}

function TrialPipelineCard({ trial, programName }: TrialPipelineCardProps) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("AdminTrials");
  const [status, setStatus] = useState<TrialStatus>(trial.status);
  const [note, setNote] = useState<string>(trial.adminNote);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateTrialStatusAction({
        trialId: trial.id,
        status,
        adminNote: note,
        locale,
      });
      if (!res.ok) {
        setFeedback(res.error.message);
        return;
      }
      setFeedback(t(`statuses.${status}`));
      router.refresh();
    });
  }

  return (
    <Card data-testid={`trial-card-${trial.id}`}>
      <CardHeader className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                trial.status === "CONVERTED"
                  ? "success"
                  : trial.status === "LOST"
                    ? "accent"
                    : "secondary"
              }
              data-testid={`trial-status-badge-${trial.id}`}
            >
              {t(`statuses.${trial.status}`)}
            </Badge>
            <span className="text-muted-foreground font-mono text-xs">{trial.id}</span>
          </div>
          <CardTitle className="mt-2 text-lg">
            {programName} • {trial.level}
          </CardTitle>
        </div>
        <p className="text-muted-foreground text-xs font-medium">
          {formatJakartaDateTime(new Date(trial.scheduledAtIso), locale)}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <p className="text-brand-primary text-xs font-bold uppercase">{t("studentLabel")}</p>
            <p className="text-text-strong font-medium">
              {trial.studentName} ({trial.studentAge})
            </p>
          </div>
          <div>
            <p className="text-brand-primary text-xs font-bold uppercase">{t("contactLabel")}</p>
            <p className="text-text-strong font-medium">{trial.contactName}</p>
            <p className="text-muted-foreground text-xs">
              {trial.contactEmail} • {trial.contactPhone}
            </p>
          </div>
          <div>
            <p className="text-brand-primary text-xs font-bold uppercase">{t("scheduleLabel")}</p>
            <p className="text-text-body text-xs font-semibold uppercase">
              {trial.format} • {trial.delivery}
            </p>
          </div>
        </div>

        <div className="border-border flex flex-col gap-2.5 border-t pt-4 sm:flex-row sm:items-center">
          <select
            aria-label={t("saveStatusButton")}
            value={status}
            onChange={(e) => setStatus(e.target.value as TrialStatus)}
            data-testid={`trial-status-select-${trial.id}`}
            className="border-border text-text-strong min-h-11 rounded-lg border bg-white px-3 py-2 text-sm"
          >
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {t(`statuses.${st}`)}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("notePlaceholder")}
            className="border-border text-text-strong min-h-11 flex-1 rounded-lg border bg-white px-3 py-2 text-sm"
          />

          <Button
            type="button"
            size="sm"
            disabled={isPending}
            onClick={handleSave}
            data-testid={`trial-status-save-${trial.id}`}
          >
            {isPending ? t("saving") : t("saveStatusButton")}
          </Button>
        </div>

        {feedback && (
          <p className="text-xs font-semibold text-[#14532D]" role="status">
            ✓ {feedback}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

interface TrialPipelineBoardProps {
  trials: TrialBooking[];
  programNames: Record<string, string>;
}

export function TrialPipelineBoard({ trials, programNames }: TrialPipelineBoardProps) {
  const t = useTranslations("AdminTrials");

  if (trials.length === 0) {
    return (
      <Card className="p-8 text-center">
        <h2 className="font-heading text-text-strong text-xl font-bold">{t("emptyTitle")}</h2>
        <p className="text-muted-foreground mt-2 text-sm">{t("emptyDesc")}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {trials.map((trial) => (
        <TrialPipelineCard
          key={trial.id}
          trial={trial}
          programName={programNames[trial.programSlug] ?? trial.programSlug}
        />
      ))}
    </div>
  );
}
