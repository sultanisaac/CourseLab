"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDayOfWeek } from "@/lib/format";
import type {
  AttendanceStatus,
  StudentProfile,
  TutorAvailabilityBlock,
} from "@/lib/schemas/portal";
import {
  recordTutorSessionFeedbackAction,
  saveTutorAvailabilityAction,
} from "@/server/actions/portal";

export function SessionFeedbackForm({
  sessionId,
  classId,
  programId,
  programSlug,
  students,
}: {
  sessionId: string;
  classId: string;
  programId: string;
  programSlug: string;
  students: StudentProfile[];
}) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("Portals.tutor");

  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [attendanceStatus, setAttendanceStatus] = useState<AttendanceStatus>("present");
  const [topic, setTopic] = useState("");
  const [homework, setHomework] = useState("");
  const [comment, setComment] = useState("");
  const [levelPct, setLevelPct] = useState(72);
  const [listening, setListening] = useState(84);
  const [speaking, setSpeaking] = useState(80);
  const [reading, setReading] = useState(86);
  const [writing, setWriting] = useState(78);
  const [vocabulary, setVocabulary] = useState(88);
  const [grammar, setGrammar] = useState(82);
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await recordTutorSessionFeedbackAction({
        sessionId,
        classId,
        studentId,
        programId,
        programSlug,
        attendanceStatus,
        topic,
        homework,
        comment,
        levelProgressPercent: levelPct,
        skills: { listening, speaking, reading, writing, vocabulary, grammar },
        locale,
      });
      if (!res.ok) {
        setMsg(res.error.message);
        return;
      }
      setTopic("");
      setHomework("");
      setComment("");
      setMsg("✓ Saved to Redis");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="tf-student" className="text-text-strong block text-sm font-medium">
            Student
          </label>
          <select
            id="tf-student"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="border-border mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="tf-att" className="text-text-strong block text-sm font-medium">
            Attendance
          </label>
          <select
            id="tf-att"
            value={attendanceStatus}
            onChange={(e) => setAttendanceStatus(e.target.value as AttendanceStatus)}
            className="border-border mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          >
            <option value="present">Present</option>
            <option value="late">Late</option>
            <option value="absent">Absent</option>
            <option value="excused">Excused</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="tf-topic" className="text-text-strong block text-sm font-medium">
            Session Topic
          </label>
          <input
            id="tf-topic"
            type="text"
            required
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., HSK 3 Lesson 9: Dialogues"
            className="border-border mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="tf-hw" className="text-text-strong block text-sm font-medium">
            Homework (Optional)
          </label>
          <input
            id="tf-hw"
            type="text"
            value={homework}
            onChange={(e) => setHomework(e.target.value)}
            className="border-border mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="tf-comment" className="text-text-strong block text-sm font-medium">
          Tutor Session Note
        </label>
        <textarea
          id="tf-comment"
          rows={3}
          required
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="border-border mt-1.5 block w-full rounded-lg border bg-white px-3 py-2 text-sm"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Level %", val: levelPct, set: setLevelPct },
          { label: "Listening", val: listening, set: setListening },
          { label: "Speaking", val: speaking, set: setSpeaking },
          { label: "Reading", val: reading, set: setReading },
          { label: "Writing", val: writing, set: setWriting },
          { label: "Vocabulary", val: vocabulary, set: setVocabulary },
          { label: "Grammar", val: grammar, set: setGrammar },
        ].map((field) => (
          <div key={field.label}>
            <label className="text-brand-primary block text-xs font-semibold">{field.label}</label>
            <input
              type="number"
              min={0}
              max={100}
              value={field.val}
              onChange={(e) => field.set(Number(e.target.value))}
              className="border-border mt-1 block min-h-10 w-full rounded-lg border bg-white px-2.5 py-1.5 text-sm"
            />
          </div>
        ))}
      </div>

      {msg && (
        <p
          role="status"
          data-testid="tutor-feedback-status"
          className="text-sm font-semibold text-[#14532D]"
        >
          {msg}
        </p>
      )}
      <Button type="submit" variant="cta" disabled={isPending} data-testid="tutor-feedback-submit">
        {t("saveFeedbackButton")}
      </Button>
    </form>
  );
}

export function AvailabilityEditorForm({
  initialBlocks,
}: {
  initialBlocks: TutorAvailabilityBlock[];
}) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("Portals.tutor");

  const [blocks, setBlocks] = useState<TutorAvailabilityBlock[]>(initialBlocks);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState("18:00");
  const [endTime, setEndTime] = useState("20:00");
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function addBlock() {
    setBlocks((prev) => [...prev, { dayOfWeek, startTime, endTime }]);
  }

  function removeBlock(idx: number) {
    setBlocks((prev) => prev.filter((_, i) => i !== idx));
  }

  function saveAll() {
    setMsg(null);
    startTransition(async () => {
      const res = await saveTutorAvailabilityAction({ blocks, locale });
      if (res.ok) {
        setMsg(`✓ Saved ${res.data.count} blocks`);
        router.refresh();
      } else {
        setMsg(res.error.message);
      }
    });
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        {blocks.map((block, idx) => (
          <div
            key={`${block.dayOfWeek}-${block.startTime}-${idx}`}
            className="border-border flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm"
          >
            <span className="text-text-strong font-medium">
              {formatDayOfWeek(block.dayOfWeek, locale)} • {block.startTime}–{block.endTime} WIB
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={() => removeBlock(idx)}>
              ×
            </Button>
          </div>
        ))}
      </div>

      <div className="border-border bg-surface-tint/50 flex flex-wrap items-end gap-3 rounded-xl border p-4">
        <div>
          <label className="text-brand-primary block text-xs font-bold">Day</label>
          <select
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(Number(e.target.value))}
            className="border-border mt-1 min-h-10 rounded-lg border bg-white px-3 py-2 text-sm"
          >
            {[1, 2, 3, 4, 5, 6].map((d) => (
              <option key={d} value={d}>
                {formatDayOfWeek(d, locale)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-brand-primary block text-xs font-bold">Start (WIB)</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="border-border mt-1 min-h-10 rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-brand-primary block text-xs font-bold">End (WIB)</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="border-border mt-1 min-h-10 rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
        <Button type="button" variant="outline" size="sm" onClick={addBlock}>
          + Add Slot
        </Button>
      </div>

      {msg && <p className="text-sm font-semibold text-[#14532D]">{msg}</p>}
      <Button type="button" variant="cta" disabled={isPending} onClick={saveAll}>
        {t("saveAvailabilityButton")}
      </Button>
    </div>
  );
}
