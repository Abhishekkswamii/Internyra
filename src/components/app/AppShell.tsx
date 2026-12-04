"use client";

import React, { Suspense } from "react";
import Image from "next/image";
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

function UserAvatar({ photoURL, initial, size = 32 }: { photoURL?: string | null; initial: string; size?: number }) {
  if (photoURL) {
    return (
      <Image
        src={photoURL}
        alt=""
        width={size}
        height={size}
        className="rounded-full object-cover"
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <div
      className="grid place-items-center rounded-full bg-[var(--brand-primary)] text-white font-semibold text-xs"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {initial}
    </div>
  );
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
            className={`relative flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium transition-colors rounded-full ${
              isActive
                ? "bg-[var(--ink-primary)]/[0.07] dark:bg-white/[0.1] text-[var(--ink-primary)] font-semibold"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--ink-primary)]/[0.04] dark:hover:bg-white/[0.05]"
            }`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[var(--brand-ink)]" : ""}`} aria-hidden="true" />
            <span>{item.label}</span>
            {item.href === "/app/admin" && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-[var(--status-risk-bg)] text-[var(--status-risk-text)] border border-[var(--status-risk-border)]">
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
      className="md:hidden fixed inset-x-3 z-40 glass-capsule rounded-full px-2 py-1.5 flex items-center justify-around"
      style={{
        bottom: "max(env(safe-area-inset-bottom), 10px)",
        paddingBottom: "max(env(safe-area-inset-bottom), 6px)",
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
            className={`relative flex flex-col items-center justify-center py-1.5 px-3 rounded-full touch-target transition-colors ${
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
  const userPhoto = user?.photoURL;

  return (
    <div className="min-h-dvh bg-[var(--canvas)] text-[var(--ink-primary)] flex flex-col antialiased transition-colors">
      {/* Floating Glass Capsule Navbar — matches landing page style */}
      <div className="sticky top-0 z-30 px-3 sm:px-5 lg:px-6 pt-3">
        <header className="glass-capsule rounded-full max-w-7xl mx-auto flex items-center justify-between gap-3 px-4 sm:px-5 h-14 transition-colors">
          {/* Left: Logo + Nav */}
          <div className="flex items-center gap-4 min-w-0">
            {/* Mobile: Logo + Title */}
            <div className="md:hidden flex items-center gap-2.5">
              <Logo variant="icon" size="sm" href="/app" />
              <p className="text-sm font-semibold text-[var(--ink-primary)] truncate" data-testid="mobile-title">
                {pageTitle(pathname)}
              </p>
            </div>

            {/* Desktop: Full Logo */}
            <div className="hidden md:block shrink-0">
              <Logo variant="full" size="sm" href="/app" />
            </div>

            {/* Desktop Nav */}
            <div className="hidden md:block">
              <Suspense fallback={null}>
                <DesktopNav />
              </Suspense>
            </div>
          </div>

          {/* Right: Search + Actions + User */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Desktop Search */}
            <form onSubmit={handleGlobalSearch} className="hidden lg:flex items-center relative">
              <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search inspections..."
                aria-label="Search inspections"
                className="w-48 bg-[var(--ink-primary)]/[0.04] dark:bg-white/[0.06] border border-[var(--border-subtle)] rounded-full pl-8 pr-3 py-1.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--brand-bright)] focus:w-64 focus:bg-[var(--surface-0)] transition-all"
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

            {/* User Avatar */}
            <Link
              href="/app/settings"
              className="flex items-center gap-2 hover:opacity-85 transition-opacity"
              aria-label="Account settings"
            >
              <UserAvatar photoURL={userPhoto} initial={userInitial} size={32} />
              <span className="hidden lg:block text-xs font-semibold text-[var(--ink-primary)] truncate max-w-[100px]">
                {userDisplayName}
              </span>
            </Link>

            {signedIn && (
              <button
                type="button"
                onClick={() => logout()}
                className="hidden md:flex items-center text-[var(--ink-muted)] hover:text-[var(--status-risk-text)] transition-colors"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>
      </div>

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
