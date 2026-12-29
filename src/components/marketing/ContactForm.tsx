"use client";

import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/routing";
import { submitContactInquiryAction } from "@/server/actions/contact";

export function ContactForm() {
  const locale = useLocale() as Locale;
  const t = useTranslations("Pages.contact");
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const formData = new FormData(event.currentTarget);
    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      topic: String(formData.get("topic") ?? "language"),
      message: String(formData.get("message") ?? ""),
      locale,
    };

    startTransition(async () => {
      const result = await submitContactInquiryAction(payload);
      if (result.ok) {
        setSubmittedId(result.data.id);
      } else {
        setErrorMessage(result.error.message);
      }
    });
  }

  if (submittedId) {
    return (
      <div
        role="status"
        data-testid="contact-success"
        className="border-status-success/30 bg-status-success/10 rounded-xl border p-6"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="text-status-success mt-0.5 h-6 w-6 shrink-0"
            aria-hidden="true"
          />
          <div>
            <h3 className="font-heading text-text-strong text-lg font-bold">{t("successTitle")}</h3>
            <p className="text-text-body mt-1 text-sm">{t("successDesc", { id: submittedId })}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMessage && (
        <div
          role="alert"
          data-testid="contact-error"
          className="border-brand-secondary/30 bg-brand-secondary/10 text-brand-secondary-dark rounded-lg border px-4 py-3 text-sm font-medium"
        >
          {errorMessage}
        </div>
      )}

      <div>
        <label htmlFor="contact-name" className="text-text-strong block text-sm font-medium">
          {t("nameLabel")}
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          required
          minLength={2}
          placeholder={t("namePlaceholder")}
          className="border-border text-text-strong placeholder:text-muted-foreground focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-email" className="text-text-strong block text-sm font-medium">
            {t("emailLabel")}
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            placeholder={t("emailPlaceholder")}
            className="border-border text-text-strong placeholder:text-muted-foreground focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="contact-phone" className="text-text-strong block text-sm font-medium">
            {t("phoneLabel")}
          </label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            required
            placeholder={t("phonePlaceholder")}
            className="border-border text-text-strong placeholder:text-muted-foreground focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-topic" className="text-text-strong block text-sm font-medium">
          {t("topicLabel")}
        </label>
        <select
          id="contact-topic"
          name="topic"
          defaultValue="language"
          className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
        >
          <option value="language">{t("topics.language")}</option>
          <option value="bimbel">{t("topics.bimbel")}</option>
          <option value="trial">{t("topics.trial")}</option>
          <option value="corporate">{t("topics.corporate")}</option>
          <option value="other">{t("topics.other")}</option>
        </select>
      </div>

      <div>
        <label htmlFor="contact-message" className="text-text-strong block text-sm font-medium">
          {t("messageLabel")}
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          required
          minLength={10}
          placeholder={t("messagePlaceholder")}
          className="border-border text-text-strong placeholder:text-muted-foreground focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm focus:ring-2 focus:outline-none"
        />
      </div>

      <Button type="submit" variant="cta" disabled={isPending} className="w-full sm:w-auto">
        {isPending ? t("submitting") : t("submitButton")}
      </Button>
    </form>
  );
}
