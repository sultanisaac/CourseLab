import { getTranslations } from "next-intl/server";
import { PortalShell, type PortalShellNavItem } from "@/components/layout/PortalShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [tNav, tShell] = await Promise.all([
    getTranslations("Portals.nav"),
    getTranslations("Portals.shell"),
  ]);

  const items: PortalShellNavItem[] = [
    { href: "/admin", label: tNav("adminKpis"), icon: "adminKpis", matchExact: true },
    { href: "/admin/program", label: tNav("adminPrograms"), icon: "adminPrograms" },
    { href: "/admin/kelas", label: tNav("adminClasses"), icon: "adminClasses" },
    { href: "/admin/trial", label: tNav("adminTrials"), icon: "adminTrials" },
    { href: "/admin/siswa", label: tNav("adminStudents"), icon: "adminStudents" },
    { href: "/admin/pengajar", label: tNav("adminTutors"), icon: "adminTutors" },
    { href: "/admin/tagihan", label: tNav("adminInvoices"), icon: "adminInvoices" },
    { href: "/admin/konten", label: tNav("adminContent"), icon: "adminContent" },
    { href: "/admin/pengaturan", label: tNav("adminSettings"), icon: "adminSettings" },
  ];

  return (
    <PortalShell
      sectionTitle={tShell("adminSection")}
      navLabel="Admin navigation"
      storageKey="cl_sidebar_admin"
      collapseLabel={tShell("collapseSidebar")}
      expandLabel={tShell("expandSidebar")}
      items={items}
    >
      {children}
    </PortalShell>
  );
}
