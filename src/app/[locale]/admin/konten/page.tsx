import { getTranslations, setRequestLocale } from "next-intl/server";
import { AdminAnnouncementForm } from "@/components/admin/AdminCrudForms";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { getLocalizedText } from "@/lib/schemas/common";
import { requireRole } from "@/server/auth/session";
import { getAllAnnouncements, getAllContactInquiries, getAllFaqs } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function AdminContentPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  await requireRole(["admin"], locale);
  const [tAdmin, announcements, faqs, inquiries] = await Promise.all([
    getTranslations("Portals.admin"),
    getAllAnnouncements(),
    getAllFaqs(),
    getAllContactInquiries(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <h1 className="font-heading text-brand-primary text-2xl font-bold">
            {tAdmin("addAnnouncementTitle")}
          </h1>
        </CardHeader>
        <CardContent>
          <AdminAnnouncementForm />
        </CardContent>
      </Card>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="font-heading text-brand-primary text-xl font-bold">
            Announcements ({announcements.length})
          </h2>
          <div className="mt-4 space-y-3">
            {announcements.map((ann) => (
              <Card key={ann.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">
                      {getLocalizedText(ann.title, locale)}
                    </CardTitle>
                    <Badge variant={ann.active ? "default" : "outline"}>
                      {ann.active ? "Active" : "Archived"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="text-text-body text-sm">
                  {getLocalizedText(ann.body, locale)}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-heading text-brand-primary text-xl font-bold">
            FAQs ({faqs.length})
          </h2>
          <div className="mt-4 space-y-3">
            {faqs.slice(0, 8).map((faq) => (
              <Card key={faq.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-sm">
                      {getLocalizedText(faq.question, locale)}
                    </CardTitle>
                    <Badge variant="secondary">{faq.category}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="text-text-body text-xs">
                  {getLocalizedText(faq.answer, locale)}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>

      {/* Live Contact Form Inquiries from Redis */}
      <section className="mt-10">
        <h2 className="font-heading text-brand-primary text-xl font-bold">
          Contact Form Inquiries ({inquiries.length})
        </h2>
        {inquiries.length === 0 ? (
          <Card className="mt-4 p-5">
            <p className="text-muted-foreground text-sm">No contact inquiries submitted yet.</p>
          </Card>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {inquiries.map((inq) => (
              <Card key={inq.id}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">{inq.name}</CardTitle>
                    <Badge variant="secondary">{inq.topic}</Badge>
                  </div>
                  <p className="text-muted-foreground font-mono text-xs break-all">
                    {inq.email} • {inq.phone}
                  </p>
                </CardHeader>
                <CardContent className="text-text-body text-sm">{inq.message}</CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
