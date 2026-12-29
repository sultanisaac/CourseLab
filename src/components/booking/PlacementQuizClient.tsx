"use client";

import { useState, useTransition } from "react";
import { Award, CheckCircle2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { PlacementQuiz } from "@/lib/schemas/booking";
import { getLocalizedText } from "@/lib/schemas/common";
import { submitPlacementTestAction } from "@/server/actions/booking";
import type { PlacementResultData } from "@/server/services/placement";

interface PlacementQuizClientProps {
  quiz: PlacementQuiz;
}

export function PlacementQuizClient({ quiz }: PlacementQuizClientProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Placement");

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<PlacementResultData | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSelectAnswer(questionId: string, optionIndex: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    startTransition(async () => {
      const res = await submitPlacementTestAction({
        languageSlug: quiz.languageSlug,
        answers,
        leadName: leadName.trim(),
        leadEmail: leadEmail.trim(),
        leadPhone: leadPhone.trim(),
        consent,
        locale,
      });

      if (!res.ok) {
        setErrorMsg(res.error.message);
        return;
      }

      setResult(res.data);
    });
  }

  if (result) {
    return (
      <Card data-testid="placement-result" className="border-brand-primary/25 bg-surface-tint/60">
        <CardHeader className="space-y-2">
          <Badge variant="default" className="w-fit">
            <Award className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            {t("resultBadge")}
          </Badge>
          <CardTitle className="text-brand-primary text-3xl" data-testid="suggested-level">
            {result.submission.suggestedLevel}
          </CardTitle>
          <p className="text-text-body text-sm font-medium">
            {t("scoreLabel", {
              correct: result.submission.correctCount,
              total: result.submission.totalQuestions,
              score: result.submission.score,
              maxScore: result.submission.maxScore,
            })}
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-text-body text-base leading-relaxed">{result.levelSummary}</p>

          <div className="flex flex-wrap gap-3">
            <Button variant="cta" asChild data-testid="placement-book-trial-cta">
              <Link
                href={{
                  pathname: "/trial",
                  query: {
                    program: quiz.languageSlug,
                    level: result.submission.suggestedLevel,
                    step: "2",
                    source: "placement-test",
                  },
                }}
              >
                {t("bookTrialAtLevel", { level: result.submission.suggestedLevel })}
              </Link>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setResult(null);
                setAnswers({});
              }}
            >
              {t("retakeQuiz")}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const answeredCount = Object.keys(answers).length;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-text-strong text-2xl font-bold">
          {getLocalizedText(quiz.title, locale)}
        </h2>
        <Badge variant="secondary">
          {t("questionProgress", { current: answeredCount, total: quiz.questions.length })}
        </Badge>
      </div>

      <div className="space-y-4">
        {quiz.questions.map((q, qIdx) => (
          <Card key={q.id}>
            <CardHeader>
              <p className="font-heading text-text-strong text-base font-semibold">
                {qIdx + 1}. {getLocalizedText(q.prompt, locale)}
              </p>
            </CardHeader>
            <CardContent className="grid gap-2.5 sm:grid-cols-2">
              {q.options.map((opt, optIdx) => {
                const selected = answers[q.id] === optIdx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelectAnswer(q.id, optIdx)}
                    aria-pressed={selected}
                    data-testid={`quiz-${q.id}-opt-${optIdx}`}
                    className={
                      selected
                        ? "border-brand-primary bg-surface-tint text-brand-primary flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-2 px-3.5 py-2 text-left text-sm font-bold"
                        : "border-border text-text-body hover:bg-surface-tint/40 flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border bg-white px-3.5 py-2 text-left text-sm"
                    }
                  >
                    {selected && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
                    <span>{opt}</span>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Lead Capture Gate (§8.4) */}
      <Card className="border-brand-primary/25 bg-surface-tint/50">
        <CardHeader>
          <CardTitle>{t("leadGateTitle")}</CardTitle>
          <p className="text-text-body text-sm">{t("leadGateSubtitle")}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              data-testid="placement-error"
              className="border-brand-secondary/30 bg-brand-secondary/10 text-brand-secondary-dark rounded-lg border px-4 py-3 text-sm font-medium"
            >
              {errorMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="plc-name" className="text-text-strong block text-sm font-medium">
                {t("leadNameLabel")}
              </label>
              <input
                id="plc-name"
                type="text"
                required
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="plc-email" className="text-text-strong block text-sm font-medium">
                {t("leadEmailLabel")}
              </label>
              <input
                id="plc-email"
                type="email"
                required
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
                className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="plc-phone" className="text-text-strong block text-sm font-medium">
                {t("leadPhoneLabel")}
              </label>
              <input
                id="plc-phone"
                type="tel"
                required
                placeholder="081234567890"
                value={leadPhone}
                onChange={(e) => setLeadPhone(e.target.value)}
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
            <span>{t("leadConsentLabel")}</span>
          </label>

          <Button type="submit" variant="cta" disabled={isPending} data-testid="placement-submit">
            {isPending ? t("submitting") : t("submitQuizButton")}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
