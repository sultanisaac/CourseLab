import { getTranslations, setRequestLocale } from "next-intl/server";
import { AddChildForm } from "@/components/portal/PortalClientForms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { requireRole } from "@/server/auth/session";
import { getChildrenByParent } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function PortalChildrenPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const { user } = await requireRole(["parent"], locale);
  const [tPortals, children] = await Promise.all([
    getTranslations("Portals"),
    getChildrenByParent(user.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-heading text-brand-primary text-3xl font-bold">
        {tPortals("nav.children")}
      </h1>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {children.map((child) => (
          <Card key={child.id} data-testid={`child-card-${child.id}`}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>{child.name}</CardTitle>
                <Badge variant="secondary">{child.schoolLevel}</Badge>
              </div>
            </CardHeader>
            <CardContent className="text-text-body flex flex-wrap items-center justify-between gap-3 text-sm">
              <span>DOB: {child.birthDate}</span>
              <Button variant="outline" size="sm" asChild>
                <Link href={{ pathname: "/portal/progres", query: { child: child.id } }}>
                  {tPortals("nav.progress")} →
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>{tPortals("addChildTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <AddChildForm />
        </CardContent>
      </Card>
    </div>
  );
}
