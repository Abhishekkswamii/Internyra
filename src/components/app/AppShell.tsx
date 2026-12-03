"use client";

import React, { useState, Suspense } from "react";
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
  ArrowUpRight,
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
    <nav aria-label="Primary" className="space-y-1">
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
            className={`group flex items-center justify-between px-3 py-2 rounded-full text-[13px] transition-colors ${
              isActive
                ? "bg-[var(--ink-primary)]/[0.08] dark:bg-white/[0.11] text-[var(--ink-primary)] font-semibold"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--ink-primary)]/[0.04] dark:hover:bg-white/[0.05] font-medium"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon
                className={`w-4 h-4 shrink-0 transition-colors ${
                  isActive
                    ? "text-[var(--brand-ink)]"
                    : "text-[var(--ink-muted)] group-hover:text-[var(--ink-primary)]"
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </div>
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
      className="md:hidden fixed inset-x-3 z-40 rounded-full glass-capsule px-2 py-1 flex items-center justify-around"
      style={{
        bottom: "max(env(safe-area-inset-bottom), 10px)",
        paddingBottom: "max(env(safe-area-inset-bottom), 6px)",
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
            className={`flex flex-1 flex-col items-center justify-center py-1.5 px-2 rounded-full touch-target transition-colors ${
              isActive
                ? "text-[var(--ink-primary)] font-semibold bg-[var(--ink-primary)]/[0.08] dark:bg-white/[0.11]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <Icon
              className={`w-4 h-4 ${
                isActive ? "text-[var(--brand-ink)]" : "text-[var(--ink-muted)]"
              }`}
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium mt-0.5 tracking-tight">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAnonymous, isAdmin, logout } = useAuth();
  const signedIn = Boolean(user && !isAnonymous);
  const [searchQuery, setSearchQuery] = useState("");
  const topBarRef = React.useRef<HTMLElement>(null);
  const isAdminArea = pathname.startsWith("/app/admin");

  const handleBarPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || !topBarRef.current) return;
    const rect = topBarRef.current.getBoundingClientRect();
    topBarRef.current.style.setProperty("--gx", `${e.clientX - rect.left}px`);
    topBarRef.current.style.setProperty("--gy", `${e.clientY - rect.top}px`);
    topBarRef.current.style.setProperty("--glint", "1");
  };

  const handleBarPointerLeave = () => {
    topBarRef.current?.style.setProperty("--glint", "0");
  };

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/app?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const userInitial = (user?.displayName || user?.email || "U").charAt(0).toUpperCase();
  const userDisplayName = user?.displayName || user?.email?.split("@")[0] || "Student";
  const userFullEmail = user?.email || "Account session";

  return (
    <div className="min-h-dvh bg-[var(--canvas)] text-[var(--ink-primary)] flex flex-col md:flex-row antialiased transition-colors">
      {/* Desktop Detached Translucent Sidebar Rail */}
      <aside className="hidden md:flex flex-col justify-between w-60 shrink-0 glass-card h-[calc(100dvh-24px)] sticky top-3 my-3 ml-3 px-3.5 py-5 select-none z-30">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <Logo variant="full" size="sm" href="/app" />
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--surface-2)] text-[var(--ink-secondary)] border border-[var(--border-subtle)]">
              {isAdminArea ? "Operations" : "Workspace"}
            </span>
          </div>

          <div className="space-y-1.5">
            <p className="px-3 text-[11px] font-medium text-[var(--ink-muted)]">
              Navigation
            </p>
            <Suspense fallback={<div className="h-40 bg-[var(--surface-2)] rounded-lg animate-pulse" />}>
              <DesktopNav />
            </Suspense>
          </div>
        </div>

        {/* Sidebar Footer: Theme Control + User Session */}
        <div className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
          <div className="px-1 space-y-1.5">
            <p className="text-[11px] font-medium text-[var(--ink-muted)] px-1">Appearance</p>
            <ThemeToggle />
          </div>

          <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="grid place-items-center w-7 h-7 rounded-lg bg-[var(--brand-primary)] text-white font-semibold text-xs shrink-0"
                  aria-hidden="true"
                >
                  {userInitial}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[var(--ink-primary)] truncate">
                    {userDisplayName}
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)] truncate">
                    {userFullEmail}
                  </p>
                </div>
              </div>
              {isAdmin && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--status-risk-bg)] text-[var(--status-risk-text)] border border-[var(--status-risk-border)] shrink-0">
                  Admin
                </span>
              )}
            </div>

            <div className="flex items-center justify-between pt-1.5 border-t border-[var(--border-subtle)] text-[11px]">
              <div className="flex items-center gap-1.5 text-[var(--ink-muted)]">
                <span className={`w-1.5 h-1.5 rounded-full ${signedIn ? "bg-emerald-500" : "bg-[var(--ink-faint)]"}`} />
                <span>{signedIn ? "Active session" : "Guest"}</span>
              </div>
              {signedIn && (
                <button
                  type="button"
                  onClick={() => logout()}
                  className="inline-flex items-center gap-1 text-[var(--ink-secondary)] hover:text-[var(--status-risk-text)] font-medium transition-colors"
                >
                  <LogOut className="w-3 h-3" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              )}
            </div>
          </div>

          <div className="px-2 flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
            <span>Internyra</span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 hover:text-[var(--brand-ink)] transition-colors"
              title="Return to public landing page"
            >
              <span>Public site</span>
              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Detached Floating Glass Top Header Capsule */}
        <div className="sticky top-3 z-20 mx-3 sm:mx-6 lg:mx-8 mt-3">
          <header
            ref={topBarRef}
            onPointerMove={handleBarPointerMove}
            onPointerLeave={handleBarPointerLeave}
            className="relative glass-capsule rounded-full flex items-center justify-between gap-3 px-3.5 sm:px-5 h-14 transition-colors"
          >
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full overflow-hidden">
              <span
                className="absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: "var(--glint, 0)",
                  background:
                    "radial-gradient(220px circle at var(--gx, 50%) var(--gy, 0%), rgba(255, 255, 255, 0.36), transparent 68%)",
                }}
              />
              <span
                className="hidden dark:block absolute inset-0 transition-opacity duration-300"
                style={{
                  opacity: "var(--glint, 0)",
                  background:
                    "radial-gradient(220px circle at var(--gx, 50%) var(--gy, 0%), rgba(141, 189, 214, 0.14), transparent 68%)",
                }}
              />
            </span>
            <div className="relative z-10 flex items-center justify-between gap-3 w-full">
            <div className="flex items-center gap-3 flex-1 min-w-0 max-w-lg">
              <div className="md:hidden flex items-center gap-2.5 min-w-0">
                <Logo variant="icon" size="sm" href="/app" />
                <p className="truncate text-sm font-semibold text-[var(--ink-primary)]" data-testid="mobile-title">
                  {pageTitle(pathname)}
                </p>
              </div>

              <form onSubmit={handleGlobalSearch} className="hidden md:flex items-center w-full max-w-sm relative">
                <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 pointer-events-none" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search inspections..."
                  aria-label="Search inspections"
                  className="w-full bg-[var(--ink-primary)]/[0.04] dark:bg-white/[0.06] border border-[var(--border-subtle)] rounded-full pl-8 pr-3 py-1.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--brand-bright)] focus:bg-[var(--surface-0)] transition-colors"
                />
              </form>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="md:hidden">
                <ThemeToggle compact />
              </div>

              {pathname !== "/app" && pathname !== "/app/verify" && (
                <Link
                  href="/app/verify"
                  aria-label="New inspection"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--brand-hover)] transition-all active:scale-[0.98]"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">New inspection</span>
                </Link>
              )}

              <Link
                href="/app/settings"
                aria-label="Account settings"
                className="flex items-center gap-2 pl-2 border-l border-[var(--border-light)] hover:opacity-85 transition-opacity"
              >
                <div
                  className="grid place-items-center w-7 h-7 rounded-full bg-[var(--surface-2)] text-[var(--ink-primary)] font-semibold text-xs border border-[var(--border-light)]"
                  aria-hidden="true"
                >
                  {userInitial}
                </div>
                <div className="hidden lg:block text-left max-w-[130px]">
                  <p className="text-xs font-semibold text-[var(--ink-primary)] leading-tight truncate">
                    {userDisplayName}
                  </p>
                </div>
              </Link>
            </div>
            </div>
          </header>
        </div>

        <main className="flex-1 px-4 pt-6 sm:px-6 sm:pt-7 lg:px-8 max-w-6xl w-full mx-auto pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-14">
          {children}
        </main>

        <Suspense fallback={null}>
          <MobileNav />
        </Suspense>
      </div>
    </div>
  );
}
