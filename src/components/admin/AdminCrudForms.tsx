"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { PROGRAM_ICON_OPTIONS, ProgramIcon } from "@/components/ui/CountryFlag";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { Branch, BusinessSettings, Program, Tutor } from "@/lib/schemas/catalog";
import { getLocalizedText } from "@/lib/schemas/common";
import {
  adminAddAnnouncementAction,
  adminCreateClassAction,
  adminCreateProgramAction,
  adminCreateTutorAction,
  adminSaveBusinessSettingsAction,
} from "@/server/actions/portal";

export function AdminCreateProgramForm() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState<"language" | "bimbel">("language");
  const [flagEmoji, setFlagEmoji] = useState("fr");
  const [nameId, setNameId] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [descId, setDescId] = useState("");
  const [descEn, setDescEn] = useState("");
  const [levelsCsv, setLevelsCsv] = useState("CEFR A1, CEFR A2, CEFR B1");
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await adminCreateProgramAction({
        slug,
        category,
        flagEmoji,
        nameId,
        nameEn,
        descId,
        descEn,
        levelsCsv,
        locale,
      });
      if (!res.ok) {
        setMsg(res.error.message);
        return;
      }
      setSlug("");
      setNameId("");
      setNameEn("");
      setDescId("");
      setDescEn("");
      setMsg(`✓ Added ${res.data.slug}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <input
          placeholder="Slug (e.g. french)"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as "language" | "bimbel")}
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        >
          <option value="language">Foreign Language</option>
          <option value="bimbel">Bimbel</option>
        </select>
        <div className="border-border flex items-center gap-2 rounded-lg border bg-white px-2.5">
          <ProgramIcon
            slug={slug || flagEmoji}
            category={category}
            flagEmoji={flagEmoji}
            size="sm"
          />
          <select
            aria-label="Program Flag or Icon"
            value={flagEmoji}
            onChange={(e) => setFlagEmoji(e.target.value)}
            className="min-h-11 w-full bg-transparent text-sm focus:outline-none"
          >
            {PROGRAM_ICON_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          placeholder="Name (ID), e.g. Bahasa Prancis"
          value={nameId}
          onChange={(e) => setNameId(e.target.value)}
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <input
          placeholder="Name (EN), e.g. French"
          value={nameEn}
          onChange={(e) => setNameEn(e.target.value)}
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <input
          placeholder="Description (ID)"
          value={descId}
          onChange={(e) => setDescId(e.target.value)}
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <input
          placeholder="Description (EN)"
          value={descEn}
          onChange={(e) => setDescEn(e.target.value)}
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
      </div>
      <input
        placeholder="Levels (comma-separated)"
        value={levelsCsv}
        onChange={(e) => setLevelsCsv(e.target.value)}
        required
        className="border-border min-h-11 w-full rounded-lg border bg-white px-3 text-sm"
      />
      {msg && <p className="text-sm font-semibold text-[#14532D]">{msg}</p>}
      <Button type="submit" variant="cta" disabled={isPending} data-testid="admin-add-program">
        + Save Program
      </Button>
    </form>
  );
}

export function AdminCreateClassForm({
  programs,
  tutors,
  branches,
}: {
  programs: Program[];
  tutors: Tutor[];
  branches: Branch[];
}) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [programId, setProgramId] = useState(programs[0]?.id ?? "");
  const [level, setLevel] = useState("HSK 2");
  const [delivery, setDelivery] = useState<"online" | "offline" | "hybrid">("online");
  const [tutorId, setTutorId] = useState(tutors[0]?.id ?? "");
  const [branchId, setBranchId] = useState(branches[0]?.id ?? "");
  const [capacity, setCapacity] = useState(10);
  const [dayOfWeek, setDayOfWeek] = useState(6);
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:30");
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    const prog = programs.find((p) => p.id === programId);
    startTransition(async () => {
      const res = await adminCreateClassAction({
        programId,
        programSlug: prog?.slug ?? "mandarin",
        level,
        format: "group",
        delivery,
        tutorId,
        branchId: delivery === "online" ? null : branchId,
        capacity,
        dayOfWeek,
        startTime,
        endTime,
        locale,
      });
      if (!res.ok) {
        setMsg(res.error.message);
        return;
      }
      setMsg(`✓ Created class ${res.data.id}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <select
          value={programId}
          onChange={(e) => setProgramId(e.target.value)}
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        >
          {programs.map((p) => (
            <option key={p.id} value={p.id}>
              {getLocalizedText(p.name, locale)}
            </option>
          ))}
        </select>
        <input
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          placeholder="Level"
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <select
          value={tutorId}
          onChange={(e) => setTutorId(e.target.value)}
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        >
          {tutors.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-3 sm:grid-cols-5">
        <select
          value={delivery}
          onChange={(e) => setDelivery(e.target.value as "online" | "offline" | "hybrid")}
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        >
          <option value="online">Online</option>
          <option value="offline">Offline</option>
          <option value="hybrid">Hybrid</option>
        </select>
        <select
          value={branchId}
          onChange={(e) => setBranchId(e.target.value)}
          disabled={delivery === "online"}
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm disabled:opacity-50"
        >
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.city}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          max={30}
          value={capacity}
          onChange={(e) => setCapacity(Number(e.target.value))}
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <input
          type="time"
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <input
          type="time"
          value={endTime}
          onChange={(e) => setEndTime(e.target.value)}
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
      </div>
      <div className="flex items-center gap-3">
        <select
          value={dayOfWeek}
          onChange={(e) => setDayOfWeek(Number(e.target.value))}
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        >
          {[1, 2, 3, 4, 5, 6].map((d) => (
            <option key={d} value={d}>
              Day {d}
            </option>
          ))}
        </select>
        <Button type="submit" variant="cta" disabled={isPending}>
          + Save Class
        </Button>
      </div>
      {msg && <p className="text-sm font-semibold text-[#14532D]">{msg}</p>}
    </form>
  );
}

export function AdminCreateTutorForm() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [bioId, setBioId] = useState("");
  const [bioEn, setBioEn] = useState("");
  const [languagesCsv, setLanguagesCsv] = useState("mandarin");
  const [certificationsCsv, setCertificationsCsv] = useState("HSK 6");
  const [isNative, setIsNative] = useState(false);
  const [years, setYears] = useState(5);
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await adminCreateTutorAction({
        slug,
        name,
        bioId,
        bioEn,
        languagesCsv,
        certificationsCsv,
        isNativeSpeaker: isNative,
        experienceYears: years,
        locale,
      });
      if (!res.ok) {
        setMsg(res.error.message);
        return;
      }
      setSlug("");
      setName("");
      setBioId("");
      setBioEn("");
      setMsg(`✓ Added tutor ${res.data.slug}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <input
          placeholder="Slug (e.g. ms-claire)"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <input
          placeholder="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <input
          type="number"
          min={0}
          max={50}
          value={years}
          onChange={(e) => setYears(Number(e.target.value))}
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          placeholder="Bio (ID)"
          value={bioId}
          onChange={(e) => setBioId(e.target.value)}
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <input
          placeholder="Bio (EN)"
          value={bioEn}
          onChange={(e) => setBioEn(e.target.value)}
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <input
          placeholder="Languages CSV (e.g. mandarin, english)"
          value={languagesCsv}
          onChange={(e) => setLanguagesCsv(e.target.value)}
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <input
          placeholder="Certifications CSV"
          value={certificationsCsv}
          onChange={(e) => setCertificationsCsv(e.target.value)}
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={isNative} onChange={(e) => setIsNative(e.target.checked)} />
        <span>Native Speaker</span>
      </label>
      {msg && <p className="text-sm font-semibold text-[#14532D]">{msg}</p>}
      <Button type="submit" variant="cta" disabled={isPending}>
        + Save Tutor
      </Button>
    </form>
  );
}

export function AdminAnnouncementForm() {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [titleId, setTitleId] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [bodyId, setBodyId] = useState("");
  const [bodyEn, setBodyEn] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await adminAddAnnouncementAction({ titleId, titleEn, bodyId, bodyEn, locale });
      if (!res.ok) {
        setMsg(res.error.message);
        return;
      }
      setTitleId("");
      setTitleEn("");
      setBodyId("");
      setBodyEn("");
      setMsg("✓ Published");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          placeholder="Title (ID)"
          value={titleId}
          onChange={(e) => setTitleId(e.target.value)}
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <input
          placeholder="Title (EN)"
          value={titleEn}
          onChange={(e) => setTitleEn(e.target.value)}
          required
          className="border-border min-h-11 rounded-lg border bg-white px-3 text-sm"
        />
        <textarea
          placeholder="Body (ID)"
          rows={2}
          value={bodyId}
          onChange={(e) => setBodyId(e.target.value)}
          required
          className="border-border rounded-lg border bg-white p-3 text-sm"
        />
        <textarea
          placeholder="Body (EN)"
          rows={2}
          value={bodyEn}
          onChange={(e) => setBodyEn(e.target.value)}
          required
          className="border-border rounded-lg border bg-white p-3 text-sm"
        />
      </div>
      {msg && <p className="text-sm font-semibold text-[#14532D]">{msg}</p>}
      <Button type="submit" variant="cta" disabled={isPending}>
        + Publish Announcement
      </Button>
    </form>
  );
}

export function AdminSettingsForm({ initial }: { initial: BusinessSettings }) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("Portals.admin");
  const [whatsappNumber, setWhatsappNumber] = useState(initial.whatsappNumber);
  const [billingDay, setBillingDay] = useState(initial.billingDay);
  const [lateFeeIdr, setLateFeeIdr] = useState(initial.lateFeeIdr);
  const [rescheduleWindowHours, setRescheduleWindowHours] = useState(initial.rescheduleWindowHours);
  const [siblingDiscountPercent, setSiblingDiscountPercent] = useState(
    initial.siblingDiscountPercent,
  );
  const [multiCourseDiscountPercent, setMultiCourseDiscountPercent] = useState(
    initial.multiCourseDiscountPercent,
  );
  const [xenditMode, setXenditMode] = useState<"test" | "live">(initial.xenditMode);
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await adminSaveBusinessSettingsAction({
        whatsappNumber,
        billingDay,
        lateFeeIdr,
        rescheduleWindowHours,
        siblingDiscountPercent,
        multiCourseDiscountPercent,
        xenditMode,
        locale,
      });
      if (!res.ok) {
        setMsg(res.error.message);
        return;
      }
      setMsg("✓ Settings saved to Redis");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-brand-primary block text-xs font-bold uppercase">
            WhatsApp Number
          </label>
          <input
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            className="border-border mt-1 min-h-11 w-full rounded-lg border bg-white px-3 text-sm"
          />
        </div>
        <div>
          <label className="text-brand-primary block text-xs font-bold uppercase">
            Billing Day (1–28)
          </label>
          <input
            type="number"
            min={1}
            max={28}
            value={billingDay}
            onChange={(e) => setBillingDay(Number(e.target.value))}
            className="border-border mt-1 min-h-11 w-full rounded-lg border bg-white px-3 text-sm"
          />
        </div>
        <div>
          <label className="text-brand-primary block text-xs font-bold uppercase">
            Late Fee (IDR)
          </label>
          <input
            type="number"
            min={0}
            value={lateFeeIdr}
            onChange={(e) => setLateFeeIdr(Number(e.target.value))}
            className="border-border mt-1 min-h-11 w-full rounded-lg border bg-white px-3 text-sm"
          />
        </div>
        <div>
          <label className="text-brand-primary block text-xs font-bold uppercase">
            Reschedule Window (Hours)
          </label>
          <input
            type="number"
            min={0}
            value={rescheduleWindowHours}
            onChange={(e) => setRescheduleWindowHours(Number(e.target.value))}
            className="border-border mt-1 min-h-11 w-full rounded-lg border bg-white px-3 text-sm"
          />
        </div>
        <div>
          <label className="text-brand-primary block text-xs font-bold uppercase">
            Sibling Discount (%)
          </label>
          <input
            type="number"
            min={0}
            max={50}
            value={siblingDiscountPercent}
            onChange={(e) => setSiblingDiscountPercent(Number(e.target.value))}
            className="border-border mt-1 min-h-11 w-full rounded-lg border bg-white px-3 text-sm"
          />
        </div>
        <div>
          <label className="text-brand-primary block text-xs font-bold uppercase">
            Multi-Course Discount (%)
          </label>
          <input
            type="number"
            min={0}
            max={50}
            value={multiCourseDiscountPercent}
            onChange={(e) => setMultiCourseDiscountPercent(Number(e.target.value))}
            className="border-border mt-1 min-h-11 w-full rounded-lg border bg-white px-3 text-sm"
          />
        </div>
        <div>
          <label className="text-brand-primary block text-xs font-bold uppercase">
            Xendit Mode
          </label>
          <select
            value={xenditMode}
            onChange={(e) => setXenditMode(e.target.value as "test" | "live")}
            className="border-border mt-1 min-h-11 w-full rounded-lg border bg-white px-3 text-sm"
          >
            <option value="test">Test Mode</option>
            <option value="live">Live Mode</option>
          </select>
        </div>
      </div>
      {msg && (
        <p
          role="status"
          data-testid="admin-settings-saved"
          className="text-sm font-semibold text-[#14532D]"
        >
          {msg}
        </p>
      )}
      <Button type="submit" variant="cta" disabled={isPending} data-testid="admin-settings-save">
        {t("saveSettingsButton")}
      </Button>
    </form>
  );
}
