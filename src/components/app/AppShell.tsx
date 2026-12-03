"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import {
  LayoutDashboard,
  ShieldCheck,
  Settings,
  Plus,
  Search,
  ShieldAlert,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/lib/firebase/auth-context";

interface AppShellProps {
  children: React.ReactNode;
}

function pageTitle(pathname: string): string {
  if (pathname.startsWith("/app/verify")) return "New inspection";
  if (pathname.startsWith("/app/settings")) return "Settings";
  if (pathname.startsWith("/app/admin/reports")) return "Operations report";
  if (pathname.startsWith("/app/admin")) return "Admin console";
  if (pathname.startsWith("/app/reports")) return "Investigation report";
  return "Workspace";
}

function DesktopNav() {
  const pathname = usePathname();
  const { isAdmin } = useAuth();

  const navItems = [
    { label: "Dashboard", href: "/app", icon: LayoutDashboard },
    { label: "New inspection", href: "/app/verify", icon: ShieldCheck },
    ...(isAdmin ? [{ label: "Admin console", href: "/app/admin", icon: ShieldAlert }] : []),
    { label: "Settings", href: "/app/settings", icon: Settings },
  ];

  return (
    <nav aria-label="Primary" className="flex items-center gap-0.5">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/app"
            ? pathname === "/app" || pathname.startsWith("/app/reports")
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`relative flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium transition-colors rounded-lg ${
              isActive
                ? "text-[var(--brand-ink)] font-semibold"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--ink-primary)]/[0.04] dark:hover:bg-white/[0.05]"
            }`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[var(--brand-ink)]" : ""}`} aria-hidden="true" />
            <span>{item.label}</span>
            {isActive && (
              <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-[var(--brand-primary)]" />
            )}
            {item.href === "/app/admin" && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--status-risk-bg)] text-[var(--status-risk-text)] border border-[var(--status-risk-border)]">
                Ops
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function MobileNav() {
  const pathname = usePathname();
  const { isAdmin } = useAuth();

  const navItems = [
    { label: "Dashboard", href: "/app", icon: LayoutDashboard },
    { label: "Verify", href: "/app/verify", icon: ShieldCheck },
    ...(isAdmin ? [{ label: "Admin", href: "/app/admin", icon: ShieldAlert }] : []),
    { label: "Settings", href: "/app/settings", icon: Settings },
  ];

  return (
    <nav
      aria-label="Primary"
      data-testid="bottom-nav"
      className="md:hidden fixed inset-x-0 z-40 glass-card border-t border-[var(--border-subtle)] px-2 py-1 flex items-center justify-around"
      style={{
        bottom: "0",
        paddingBottom: "max(env(safe-area-inset-bottom), 8px)",
        marginLeft: "env(safe-area-inset-left, 0px)",
        marginRight: "env(safe-area-inset-right, 0px)",
      }}
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/app"
            ? pathname === "/app"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl touch-target transition-colors ${
              isActive
                ? "text-[var(--brand-ink)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <Icon
              className={`w-5 h-5 ${isActive ? "text-[var(--brand-ink)]" : "text-[var(--ink-muted)]"}`}
              aria-hidden="true"
            />
            <span className={`text-[10px] mt-0.5 tracking-tight ${isActive ? "font-semibold" : "font-medium"}`}>
              {item.label}
            </span>
            {isActive && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-[2px] rounded-full bg-[var(--brand-primary)]" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAnonymous, logout } = useAuth();
  const signedIn = Boolean(user && !isAnonymous);
  const [searchQuery, setSearchQuery] = React.useState("");

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/app?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const userInitial = (user?.displayName || user?.email || "U").charAt(0).toUpperCase();
  const userDisplayName = user?.displayName || user?.email?.split("@")[0] || "Student";

  return (
    <div className="min-h-dvh bg-[var(--canvas)] text-[var(--ink-primary)] flex flex-col antialiased transition-colors">
      {/* Horizontal Top Navigation Bar */}
      <header className="sticky top-0 z-30 w-full glass-card border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Logo + Desktop Nav */}
            <div className="flex items-center gap-6">
              {/* Mobile: Logo + Title */}
              <div className="md:hidden flex items-center gap-2.5">
                <Logo variant="icon" size="sm" href="/app" />
                <p className="text-sm font-semibold text-[var(--ink-primary)]" data-testid="mobile-title">
                  {pageTitle(pathname)}
                </p>
              </div>

              {/* Desktop: Full Logo */}
              <div className="hidden md:block">
                <Logo variant="full" size="sm" href="/app" />
              </div>

              {/* Desktop Nav Tabs */}
              <div className="hidden md:block">
                <Suspense fallback={null}>
                  <DesktopNav />
                </Suspense>
              </div>
            </div>

            {/* Right: Search + Actions + User */}
            <div className="flex items-center gap-3">
              {/* Desktop Search */}
              <form onSubmit={handleGlobalSearch} className="hidden lg:flex items-center relative">
                <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 pointer-events-none" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search inspections..."
                  aria-label="Search inspections"
                  className="w-52 bg-[var(--ink-primary)]/[0.04] dark:bg-white/[0.06] border border-[var(--border-subtle)] rounded-full pl-8 pr-3 py-1.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--brand-bright)] focus:w-72 focus:bg-[var(--surface-0)] transition-all"
                />
              </form>

              {/* New Inspection CTA */}
              {pathname !== "/app/verify" && (
                <Link
                  href="/app/verify"
                  aria-label="New inspection"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--brand-hover)] transition-all active:scale-[0.98]"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">New inspection</span>
                </Link>
              )}

              {/* Theme Toggle */}
              <ThemeToggle compact />

              {/* User Avatar + Dropdown */}
              <div className="flex items-center gap-2 pl-3 border-l border-[var(--border-subtle)]">
                <Link
                  href="/app/settings"
                  className="flex items-center gap-2.5 hover:opacity-85 transition-opacity"
                  aria-label="Account settings"
                >
                  <div
                    className="grid place-items-center w-8 h-8 rounded-full bg-[var(--brand-primary)] text-white font-semibold text-xs"
                    aria-hidden="true"
                  >
                    {userInitial}
                  </div>
                  <div className="hidden lg:block text-left max-w-[120px]">
                    <p className="text-xs font-semibold text-[var(--ink-primary)] leading-tight truncate">
                      {userDisplayName}
                    </p>
                  </div>
                </Link>

                {signedIn && (
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="hidden md:flex items-center gap-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--status-risk-text)] font-medium transition-colors"
                    aria-label="Sign out"
                  >
                    <LogOut className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-6 sm:px-6 sm:pt-7 lg:px-8 max-w-7xl w-full mx-auto pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-10">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <Suspense fallback={null}>
        <MobileNav />
      </Suspense>
    </div>
  );
}
