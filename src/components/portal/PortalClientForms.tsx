"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { EnrollmentStatus } from "@/lib/schemas/billing";
import {
  createChildProfileAction,
  requestRescheduleAction,
  updateOwnEnrollmentStatusAction,
  updateProfileAction,
} from "@/server/actions/portal";

export function AddChildForm() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("Portals");
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("2015-01-15");
  const [schoolLevel, setSchoolLevel] = useState("SD Kelas 5");
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await createChildProfileAction({
        name,
        birthDate,
        schoolLevel,
        languagesOfInterest: ["mandarin"],
        notes: "",
        locale,
      });
      if (!res.ok) {
        setMsg(res.error.message);
        return;
      }
      setName("");
      setMsg("✓");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="child-name" className="text-text-strong block text-sm font-medium">
            {t("childNameLabel")}
          </label>
          <input
            id="child-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="border-border mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="child-birth" className="text-text-strong block text-sm font-medium">
            {t("childBirthLabel")}
          </label>
          <input
            id="child-birth"
            type="date"
            required
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="border-border mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="child-school" className="text-text-strong block text-sm font-medium">
            {t("childSchoolLabel")}
          </label>
          <input
            id="child-school"
            type="text"
            required
            value={schoolLevel}
            onChange={(e) => setSchoolLevel(e.target.value)}
            className="border-border mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>
      {msg && <p className="text-brand-primary text-sm font-medium">{msg}</p>}
      <Button type="submit" variant="cta" disabled={isPending} data-testid="add-child-submit">
        {t("addChildButton")}
      </Button>
    </form>
  );
}

export function RescheduleForm({ studentId, classId }: { studentId: string; classId: string }) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("Portals");
  const [slotNote, setSlotNote] = useState("");
  const [reason, setReason] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMsg(null);
    startTransition(async () => {
      const res = await requestRescheduleAction({
        studentId,
        classId,
        requestedSlotNote: slotNote,
        reason,
        locale,
      });
      if (!res.ok) {
        setStatusMsg(res.error.message);
        return;
      }
      setSlotNote("");
      setReason("");
      setStatusMsg(`✓ #${res.data.id}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="rsch-slot" className="text-text-strong block text-sm font-medium">
            {t("rescheduleSlotLabel")}
          </label>
          <input
            id="rsch-slot"
            type="text"
            required
            placeholder="Sabtu 14:00 WIB"
            value={slotNote}
            onChange={(e) => setSlotNote(e.target.value)}
            className="border-border mt-1 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="rsch-reason" className="text-text-strong block text-sm font-medium">
            {t("rescheduleReasonLabel")}
          </label>
          <input
            id="rsch-reason"
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="border-border mt-1 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>
      {statusMsg && <p className="text-sm font-medium text-[#14532D]">{statusMsg}</p>}
      <Button type="submit" size="sm" disabled={isPending}>
        {t("rescheduleSubmit")}
      </Button>
    </form>
  );
}

export function EnrollmentStatusButtons({
  enrollmentId,
  currentStatus,
}: {
  enrollmentId: string;
  currentStatus: EnrollmentStatus;
}) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("Portals");
  const [isPending, startTransition] = useTransition();

  function update(status: "ACTIVE" | "PAUSED" | "CANCELLED") {
    startTransition(async () => {
      await updateOwnEnrollmentStatusAction({ enrollmentId, status, locale });
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {currentStatus === "ACTIVE" && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() => update("PAUSED")}
        >
          {t("pauseBtn")}
        </Button>
      )}
      {currentStatus === "PAUSED" && (
        <Button type="button" size="sm" disabled={isPending} onClick={() => update("ACTIVE")}>
          {t("resumeBtn")}
        </Button>
      )}
      {currentStatus !== "CANCELLED" && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isPending}
          onClick={() => update("CANCELLED")}
        >
          {t("cancelBtn")}
        </Button>
      )}
    </div>
  );
}

export function ProfileUpdateForm({
  initialName,
  initialPhone,
  initialPreferredLocale,
}: {
  initialName: string;
  initialPhone: string;
  initialPreferredLocale: Locale;
}) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const tAuth = useTranslations("Auth");
  const tPortals = useTranslations("Portals");
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [preferredLocale, setPreferredLocale] = useState<Locale>(initialPreferredLocale);
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await updateProfileAction({ name, phone, preferredLocale, locale });
      if (!res.ok) {
        setMsg(res.error.message);
        return;
      }
      setMsg("✓");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="prof-name" className="text-text-strong block text-sm font-medium">
            {tAuth("nameLabel")}
          </label>
          <input
            id="prof-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="border-border mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="prof-phone" className="text-text-strong block text-sm font-medium">
            {tAuth("phoneLabel")}
          </label>
          <input
            id="prof-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="border-border mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="prof-locale" className="text-text-strong block text-sm font-medium">
          {tPortals("preferredLocaleLabel")}
        </label>
        <select
          id="prof-locale"
          value={preferredLocale}
          onChange={(e) => setPreferredLocale(e.target.value as Locale)}
          className="border-border mt-1.5 block min-h-11 w-full max-w-xs rounded-lg border bg-white px-3 py-2 text-sm"
        >
          <option value="id">Bahasa Indonesia (ID)</option>
          <option value="en">English (EN)</option>
        </select>
      </div>

      {msg && <p className="text-sm font-semibold text-[#14532D]">{msg}</p>}
      <Button type="submit" disabled={isPending}>
        {tPortals("saveProfileButton")}
      </Button>
    </form>
  );
}
