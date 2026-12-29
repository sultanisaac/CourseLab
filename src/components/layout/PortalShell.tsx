"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Calendar,
  CalendarCheck,
  CalendarRange,
  ClipboardList,
  Clock,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  Megaphone,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Repeat,
  Settings,
  UserCheck,
  UserCircle,
  Users,
} from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type PortalIconName =
  | "dashboard"
  | "calendar"
  | "progress"
  | "invoices"
  | "enrollments"
  | "children"
  | "profile"
  | "tutorHome"
  | "tutorStudents"
  | "tutorAvailability"
  | "adminKpis"
  | "adminPrograms"
  | "adminClasses"
  | "adminTrials"
  | "adminStudents"
  | "adminTutors"
  | "adminInvoices"
  | "adminContent"
  | "adminSettings";

export type PortalNavHref =
  | "/portal"
  | "/portal/jadwal"
  | "/portal/progres"
  | "/portal/tagihan"
  | "/portal/langganan"
  | "/portal/anak"
  | "/portal/profil"
  | "/tutor"
  | "/tutor/siswa"
  | "/tutor/ketersediaan"
  | "/admin"
  | "/admin/program"
  | "/admin/kelas"
  | "/admin/trial"
  | "/admin/siswa"
  | "/admin/pengajar"
  | "/admin/tagihan"
  | "/admin/konten"
  | "/admin/pengaturan";

export interface PortalShellNavItem {
  href: PortalNavHref;
  label: string;
  icon: PortalIconName;
  matchExact?: boolean;
  matchPrefix?: string;
}

interface PortalShellProps {
  sectionTitle: string;
  navLabel: string;
  storageKey: string;
  collapseLabel: string;
  expandLabel: string;
  items: PortalShellNavItem[];
  children: React.ReactNode;
}

function renderIcon(name: PortalIconName, className: string) {
  switch (name) {
    case "dashboard":
      return <LayoutDashboard className={className} aria-hidden="true" />;
    case "calendar":
      return <Calendar className={className} aria-hidden="true" />;
    case "progress":
      return <LineChart className={className} aria-hidden="true" />;
    case "invoices":
      return <CreditCard className={className} aria-hidden="true" />;
    case "enrollments":
      return <Repeat className={className} aria-hidden="true" />;
    case "children":
      return <Users className={className} aria-hidden="true" />;
    case "profile":
      return <UserCircle className={className} aria-hidden="true" />;
    case "tutorHome":
      return <CalendarCheck className={className} aria-hidden="true" />;
    case "tutorStudents":
      return <GraduationCap className={className} aria-hidden="true" />;
    case "tutorAvailability":
      return <Clock className={className} aria-hidden="true" />;
    case "adminKpis":
      return <BarChart3 className={className} aria-hidden="true" />;
    case "adminPrograms":
      return <BookOpen className={className} aria-hidden="true" />;
    case "adminClasses":
      return <CalendarRange className={className} aria-hidden="true" />;
    case "adminTrials":
      return <ClipboardList className={className} aria-hidden="true" />;
    case "adminStudents":
      return <GraduationCap className={className} aria-hidden="true" />;
    case "adminTutors":
      return <UserCheck className={className} aria-hidden="true" />;
    case "adminInvoices":
      return <Receipt className={className} aria-hidden="true" />;
    case "adminContent":
      return <Megaphone className={className} aria-hidden="true" />;
    case "adminSettings":
      return <Settings className={className} aria-hidden="true" />;
  }
}

export function PortalShell({
  sectionTitle,
  navLabel,
  storageKey,
  collapseLabel,
  expandLabel,
  items,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === "1") {
        setCollapsed(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [storageKey]);

  function toggleSidebar() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(storageKey, next ? "1" : "0");
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }

  function isItemActive(item: PortalShellNavItem): boolean {
    if (pathname === item.href) return true;
    if (item.matchPrefix && pathname.startsWith(item.matchPrefix)) return true;
    if (!item.matchExact && pathname.startsWith(`${item.href}/`)) return true;
    return false;
  }

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1">
      {/* Desktop collapsible left sidebar */}
      <aside
        data-testid="portal-sidebar"
        data-collapsed={collapsed ? "true" : "false"}
        className={cn(
          "border-border hidden shrink-0 flex-col border-r bg-white transition-[width] duration-200 md:sticky md:top-16 md:flex md:h-[calc(100vh-4rem)]",
          collapsed ? "w-[4.5rem]" : "w-64",
        )}
      >
        <div
          className={cn(
            "border-border flex items-center border-b px-3 py-3",
            collapsed ? "justify-center" : "justify-between gap-2",
          )}
        >
          {!collapsed && (
            <span className="font-heading text-brand-primary truncate text-xs font-bold tracking-wider uppercase">
              {sectionTitle}
            </span>
          )}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-expanded={!collapsed}
            aria-label={collapsed ? expandLabel : collapseLabel}
            title={collapsed ? expandLabel : collapseLabel}
            data-testid="sidebar-toggle"
            className="border-border bg-surface-tint/60 text-brand-primary hover:bg-surface-tint focus-visible:outline-brand-primary inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav
          aria-label={navLabel}
          data-testid="desktop-sidebar-nav"
          className="flex-1 space-y-1 overflow-y-auto p-2.5"
        >
          {items.map((item) => {
            const active = isItemActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "focus-visible:outline-brand-primary flex min-h-11 items-center rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
                  collapsed ? "justify-center px-2" : "gap-3",
                  active
                    ? "bg-brand-primary font-bold text-white shadow-xs"
                    : "text-text-body hover:bg-surface-tint hover:text-brand-primary font-medium",
                )}
              >
                {renderIcon(item.icon, "h-5 w-5 shrink-0")}
                <span className={collapsed ? "sr-only" : "truncate"}>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Portal Content */}
      <div className="min-w-0 flex-1 pb-24 md:pb-12">{children}</div>

      {/* Mobile horizontally scrollable bottom navigation bar */}
      <div className="border-border fixed inset-x-0 bottom-0 z-50 border-t bg-white/95 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] backdrop-blur-md md:hidden">
        <nav
          aria-label={navLabel}
          data-testid="mobile-bottom-nav"
          className="flex [scrollbar-width:none] flex-nowrap items-center gap-1 overflow-x-auto px-2 py-1.5 [&::-webkit-scrollbar]:hidden"
        >
          {items.map((item) => {
            const active = isItemActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "focus-visible:outline-brand-primary relative flex min-h-12 min-w-[4.75rem] shrink-0 flex-col items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
                  active
                    ? "bg-surface-tint text-brand-primary font-bold"
                    : "text-text-body hover:bg-surface-tint/60 hover:text-brand-primary font-medium",
                )}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="bg-brand-primary absolute inset-x-3 top-0 h-0.5 rounded-full"
                  />
                )}
                {renderIcon(item.icon, "h-4 w-4 shrink-0")}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
