import { formatIDR, formatJakartaDateTime } from "@/lib/format";
import type { Invoice } from "@/lib/schemas/billing";
import { getLocalizedText } from "@/lib/schemas/common";

function escapePdfText(text: string): string {
  // Keep ASCII-safe characters for standard PDF Type1 Helvetica font and escape parens/backslashes
  const ascii = text.replace(/[^\x20-\x7E]/g, "-");
  return ascii.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

/**
 * Generates a valid, self-contained PDF 1.4 bilingual payment receipt (no native binaries needed).
 */
export function buildInvoiceReceiptPdf(invoice: Invoice, payerName: string): Uint8Array {
  const isEn = invoice.locale === "en";
  const programTitle = getLocalizedText(invoice.programName, invoice.locale);
  const packageTitle = getLocalizedText(invoice.packageName, invoice.locale);
  const paidDateStr = invoice.paidAt
    ? formatJakartaDateTime(invoice.paidAt, invoice.locale)
    : "N/A";

  const lines: Array<{ text: string; size: number; bold?: boolean; gap?: number }> = [
    { text: "COURSELAB JAKARTA", size: 18, bold: true, gap: 22 },
    {
      text: isEn ? "OFFICIAL TUITION PAYMENT RECEIPT" : "KUITANSI PEMBAYARAN SPP RESMI",
      size: 13,
      bold: true,
      gap: 28,
    },
    {
      text: `==================================================================`,
      size: 10,
      gap: 18,
    },
    {
      text: `${isEn ? "Receipt / Invoice ID" : "Nomor Kuitansi / Tagihan"}: ${invoice.id}`,
      size: 11,
      bold: true,
      gap: 18,
    },
    { text: `${isEn ? "Status" : "Status"}: ${invoice.status}`, size: 11, gap: 16 },
    {
      text: `${isEn ? "Billing Period" : "Periode Tagihan"}: ${invoice.period}`,
      size: 11,
      gap: 16,
    },
    { text: `${isEn ? "Paid At" : "Tanggal Bayar"}: ${paidDateStr}`, size: 11, gap: 16 },
    {
      text: `${isEn ? "Payment Method" : "Metode Pembayaran"}: ${invoice.paymentMethod ?? "Xendit"}`,
      size: 11,
      gap: 22,
    },
    { text: `${isEn ? "Payer" : "Pembayar"}: ${payerName}`, size: 11, gap: 16 },
    { text: `${isEn ? "Student" : "Nama Siswa"}: ${invoice.studentName}`, size: 11, gap: 16 },
    { text: `${isEn ? "Program" : "Program"}: ${programTitle}`, size: 11, gap: 16 },
    { text: `${isEn ? "Package" : "Paket"}: ${packageTitle}`, size: 11, gap: 22 },
    {
      text: `==================================================================`,
      size: 10,
      gap: 18,
    },
    {
      text: `${isEn ? "Subtotal" : "Subtotal"}: ${formatIDR(invoice.subtotalIdr, invoice.locale)}`,
      size: 11,
      gap: 16,
    },
    ...(invoice.discountIdr > 0
      ? [
          {
            text: `${isEn ? "Discount" : "Diskon"} (${invoice.discountReason ?? "Promo"}): -${formatIDR(invoice.discountIdr, invoice.locale)}`,
            size: 11,
            gap: 16,
          },
        ]
      : []),
    ...(invoice.lateFeeIdr > 0
      ? [
          {
            text: `${isEn ? "Late Fee" : "Biaya Keterlambatan"}: ${formatIDR(invoice.lateFeeIdr, invoice.locale)}`,
            size: 11,
            gap: 16,
          },
        ]
      : []),
    {
      text: `${isEn ? "TOTAL PAID" : "TOTAL DIBAYAR"}: ${formatIDR(invoice.amount, invoice.locale)}`,
      size: 14,
      bold: true,
      gap: 28,
    },
    ...(invoice.manualNote
      ? [{ text: `${isEn ? "Note" : "Catatan"}: ${invoice.manualNote}`, size: 10, gap: 16 }]
      : []),
    {
      text: isEn
        ? "Thank you for learning with CourseLab Jakarta. This receipt is computer-generated."
        : "Terima kasih telah belajar bersama CourseLab Jakarta. Kuitansi ini diterbitkan secara otomatis.",
      size: 9,
      gap: 16,
    },
  ];

  // Build PDF content stream
  const ops: string[] = [
    // Navy header bar
    "0 0.227 0.518 rg",
    "48 748 500 50 re f",
    "1 1 1 rg",
  ];

  let y = 780;
  lines.forEach((line, idx) => {
    if (idx === 2) {
      // Switch back to dark body text below header bar
      ops.push("0.15 0.15 0.15 rg");
      y = 720;
    }
    const fontKey = line.bold ? "/F2" : "/F1";
    ops.push("BT");
    ops.push(`${fontKey} ${line.size} Tf`);
    ops.push(`60 ${y} Td`);
    ops.push(`(${escapePdfText(line.text)}) Tj`);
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
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i += 1) {
    const offset = String(offsets[i] ?? 0).padStart(10, "0");
    pdf += `${offset} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return new TextEncoder().encode(pdf);
}
