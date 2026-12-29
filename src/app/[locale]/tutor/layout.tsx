import { getTranslations } from "next-intl/server";
import { PortalShell, type PortalShellNavItem } from "@/components/layout/PortalShell";

export default async function TutorLayout({ children }: { children: React.ReactNode }) {
  const [tNav, tShell] = await Promise.all([
    getTranslations("Portals.nav"),
    getTranslations("Portals.shell"),
  ]);

  const items: PortalShellNavItem[] = [
    {
      href: "/tutor",
      label: tNav("tutorHome"),
      icon: "tutorHome",
      matchExact: true,
      matchPrefix: "/tutor/kelas",
    },
    { href: "/tutor/siswa", label: tNav("tutorStudents"), icon: "tutorStudents" },
    {
      href: "/tutor/ketersediaan",
      label: tNav("tutorAvailability"),
      icon: "tutorAvailability",
    },
  ];

  return (
    <PortalShell
      sectionTitle={tShell("tutorSection")}
      navLabel="Tutor navigation"
      storageKey="cl_sidebar_tutor"
      collapseLabel={tShell("collapseSidebar")}
      expandLabel={tShell("expandSidebar")}
      items={items}
    >
      {children}
    </PortalShell>
  );
}
