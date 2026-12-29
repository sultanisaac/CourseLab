import { getTranslations } from "next-intl/server";
import { PortalShell, type PortalShellNavItem } from "@/components/layout/PortalShell";
import { getCurrentUser } from "@/server/auth/session";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const [user, tNav, tShell] = await Promise.all([
    getCurrentUser(),
    getTranslations("Portals.nav"),
    getTranslations("Portals.shell"),
  ]);

  const items: PortalShellNavItem[] = [
    { href: "/portal", label: tNav("dashboard"), icon: "dashboard", matchExact: true },
    { href: "/portal/jadwal", label: tNav("schedule"), icon: "calendar" },
    { href: "/portal/progres", label: tNav("progress"), icon: "progress" },
    { href: "/portal/tagihan", label: tNav("invoices"), icon: "invoices" },
    { href: "/portal/langganan", label: tNav("enrollments"), icon: "enrollments" },
    ...(user?.role === "parent"
      ? [{ href: "/portal/anak" as const, label: tNav("children"), icon: "children" as const }]
      : []),
    { href: "/portal/profil", label: tNav("profile"), icon: "profile" },
  ];

  return (
    <PortalShell
      sectionTitle={tShell("parentSection")}
      navLabel="Portal navigation"
      storageKey="cl_sidebar_portal"
      collapseLabel={tShell("collapseSidebar")}
      expandLabel={tShell("expandSidebar")}
      items={items}
    >
      {children}
    </PortalShell>
  );
}
