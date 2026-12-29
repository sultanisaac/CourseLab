import type { Locale } from "@/i18n/routing";
import type { StudentProfile, StudentProgress } from "@/lib/schemas/portal";

function escapePdf(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, "-")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

export interface ReportCardPdfInput {
  student: StudentProfile;
  progress: StudentProgress;
  programTitle: string;
  period: string;
  attendancePercent: number;
  locale: Locale;
}

/**
 * Generates a valid, self-contained PDF 1.4 bilingual monthly student report card.
 */
export function buildReportCardPdf(input: ReportCardPdfInput): Uint8Array {
  const isEn = input.locale === "en";
  const { student, progress, programTitle, period, attendancePercent } = input;
  const s = progress.skills;

  const lines: Array<{ text: string; size: number; bold?: boolean; gap?: number }> = [
    { text: "COURSELAB JAKARTA", size: 18, bold: true, gap: 22 },
    {
      text: isEn ? "MONTHLY STUDENT PROGRESS REPORT CARD" : "RAPOR PROGRES BELAJAR BULANAN",
      size: 13,
      bold: true,
      gap: 28,
    },
    {
      text: "==================================================================",
      size: 10,
      gap: 18,
    },
    {
      text: `${isEn ? "Student Name" : "Nama Siswa"}: ${student.name}`,
      size: 11,
      bold: true,
      gap: 16,
    },
    { text: `${isEn ? "School / Level" : "Jenjang"}: ${student.schoolLevel}`, size: 11, gap: 16 },
    { text: `${isEn ? "Program" : "Program"}: ${programTitle}`, size: 11, gap: 16 },
    { text: `${isEn ? "Report Period" : "Periode Rapor"}: ${period}`, size: 11, gap: 16 },
    {
      text: `${isEn ? "Current Level" : "Level Saat Ini"}: ${progress.currentLevel} -> ${progress.targetLevel} (${progress.levelProgressPercent}%)`,
      size: 11,
      bold: true,
      gap: 16,
    },
    {
      text: `${isEn ? "Monthly Attendance" : "Tingkat Kehadiran"}: ${attendancePercent}%`,
      size: 11,
      gap: 24,
    },
    {
      text: isEn ? "SKILL BREAKDOWN (0 to 100)" : "RINCIAN KEAHLIAN (0 sampai 100)",
      size: 12,
      bold: true,
      gap: 18,
    },
    {
      text: `Listening : ${s.listening}/100   |   Speaking : ${s.speaking}/100`,
      size: 11,
      gap: 16,
    },
    { text: `Reading   : ${s.reading}/100   |   Writing  : ${s.writing}/100`, size: 11, gap: 16 },
    {
      text: `Vocabulary: ${s.vocabulary}/100   |   Grammar  : ${s.grammar}/100`,
      size: 11,
      gap: 24,
    },
    { text: isEn ? "TUTOR SUMMARY" : "CATATAN PENGAJAR", size: 12, bold: true, gap: 16 },
    {
      text: (
        progress.tutorSummary ||
        (isEn
          ? "Consistent progress across sessions."
          : "Perkembangan belajar konsisten setiap sesi.")
      ).slice(0, 92),
      size: 10,
      gap: 20,
    },
    { text: isEn ? "NEXT MONTH GOAL" : "TARGET BULAN BERIKUTNYA", size: 12, bold: true, gap: 16 },
    {
      text: (
        progress.nextMonthGoal || `${isEn ? "Advance toward" : "Menuju"} ${progress.targetLevel}`
      ).slice(0, 92),
      size: 10,
      gap: 26,
    },
    {
      text: isEn
        ? "Issued by CourseLab Jakarta Portal. View live notes & attendance anytime online."
        : "Diterbitkan oleh Portal CourseLab Jakarta. Pantau catatan & kehadiran kapan saja.",
      size: 9,
      gap: 14,
    },
  ];

  const ops: string[] = ["0 0.227 0.518 rg", "48 748 500 50 re f", "1 1 1 rg"];
  let y = 780;
  lines.forEach((line, idx) => {
    if (idx === 2) {
      ops.push("0.15 0.15 0.15 rg");
      y = 720;
    }
    ops.push("BT");
    ops.push(`${line.bold ? "/F2" : "/F1"} ${line.size} Tf`);
    ops.push(`60 ${y} Td`);
    ops.push(`(${escapePdf(line.text)}) Tj`);
    ops.push("ET");
    y -= line.gap ?? 18;
  });

  const streamContent = `${ops.join("\n")}\n`;
  const streamLength = Buffer.byteLength(streamContent, "utf8");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamContent}endstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i] ?? 0).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return new TextEncoder().encode(pdf);
}
