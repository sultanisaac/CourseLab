import { NextResponse } from "next/server";
import { buildInvoiceReceiptPdf } from "@/lib/pdf-receipt";
import { getCurrentUser } from "@/server/auth/session";
import { getInvoiceById, getUserById } from "@/server/repositories";

export async function GET(_request: Request, context: { params: Promise<{ invoiceId: string }> }) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { invoiceId } = await context.params;
  const invoice = await getInvoiceById(invoiceId);
  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  if (invoice.payerUserId !== currentUser.id && currentUser.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (invoice.status !== "PAID") {
    return NextResponse.json(
      { error: "Receipt is only available for paid invoices" },
      { status: 409 },
    );
  }

  const payer = await getUserById(invoice.payerUserId);
  const pdfBytes = buildInvoiceReceiptPdf(invoice, payer?.name ?? currentUser.name);

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="courselab-receipt-${invoice.id}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
