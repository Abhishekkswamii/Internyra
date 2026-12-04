"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useRouter } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut, Menu, Settings, ShieldAlert, X } from "lucide-react";
import { useAuth } from "@/lib/firebase/auth-context";

const LINKS = [
  { href: "#workflow", id: "workflow", label: "Forensic workflow" },
  { href: "#steps", id: "steps", label: "How it works" },
  { href: "#faq", id: "faq", label: "Questions" },
];

function AccountMenu({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const label = user?.displayName || user?.email || "Account";

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const out = async () => {
    setOpen(false);
    onNavigate?.();
    await logout();
    router.push("/");
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="inline-flex items-center gap-2 rounded-full border border-[var(--border-light)] bg-[var(--surface-0)] py-1.5 pl-1.5 pr-3 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-1)] transition-colors"
      >
        <span
          className="grid h-7 w-7 place-items-center rounded-full bg-[var(--brand-primary)] text-xs font-semibold text-white"
          aria-hidden="true"
        >
          {label.charAt(0).toUpperCase()}
        </span>
        <span className="hidden max-w-[130px] truncate lg:inline" data-testid="nav-account-name">
          {label}
        </span>
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2.5 w-60 rounded-2xl glass-popover p-1.5 text-[var(--ink-primary)]"
        >
          <p className="truncate px-3 py-2 text-xs text-[var(--ink-muted)]">{user?.email}</p>
          <Link
            role="menuitem"
            href="/app/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--surface-1)]"
          >
            <Settings className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            Account settings
          </Link>
          {isAdmin && (
            <Link
              role="menuitem"
              href="/app/admin"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--surface-1)]"
            >
              <ShieldAlert className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
              Admin dashboard
            </Link>
          )}
          <button
            role="menuitem"
            type="button"
            onClick={out}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-[var(--surface-1)]"
          >
            <LogOut className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

interface NavbarProps {
  onOpenLogin?: () => void;
  onOpenSignup?: () => void;
}

export function Navbar({ onOpenLogin, onOpenSignup }: NavbarProps = {}) {
  const { user, loading, isAnonymous, isAdmin, logout } = useAuth();
  const router = useRouter();
  const signedIn = Boolean(user && !isAnonymous);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>("");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (y < 220) {
        setActive("");
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const els = LINKS.map((l) => document.getElementById(l.id)).filter(Boolean) as HTMLElement[];
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 220) return;
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-28% 0px -56% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const capsuleRef = React.useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !capsuleRef.current) return;
    const rect = capsuleRef.current.getBoundingClientRect();
    capsuleRef.current.style.setProperty("--gx", `${e.clientX - rect.left}px`);
    capsuleRef.current.style.setProperty("--gy", `${e.clientY - rect.top}px`);
    capsuleRef.current.style.setProperty("--glint", "1");
  };

  const handlePointerLeave = () => {
    capsuleRef.current?.style.setProperty("--glint", "0");
  };

  return (
    <header
      className="fixed left-1/2 -translate-x-1/2 top-3.5 sm:top-4 z-40 w-[calc(100%-24px)] sm:w-[calc(100%-48px)] max-w-[1280px]"
      style={{
        paddingLeft: "env(safe-area-inset-left, 0px)",
        paddingRight: "env(safe-area-inset-right, 0px)",
      }}
    >
      <div
        ref={capsuleRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`nav-float-in relative glass-capsule rounded-full flex items-center justify-between gap-3 transition-[height,padding,background,box-shadow] duration-300 ${
          scrolled
            ? "glass-capsule-scrolled h-[60px] px-4 sm:px-5"
            : "h-[60px] md:h-[68px] px-4 sm:px-6"
        }`}
      >
        {/* Specular glass reflection layer (fine mouse pointer only, clipped to capsule pill) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
        >
          <span
            className="absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: "var(--glint, 0)",
              background:
                "radial-gradient(240px circle at var(--gx, 50%) var(--gy, 0%), rgba(255, 255, 255, 0.42), transparent 68%)",
            }}
          />
          <span
            className="hidden dark:block absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: "var(--glint, 0)",
              background:
                "radial-gradient(240px circle at var(--gx, 50%) var(--gy, 0%), rgba(141, 189, 214, 0.16), transparent 68%)",
            }}
          />
        </span>
        <div className="relative z-10 flex w-full items-center justify-between gap-3">
        <Logo variant="full" size="md" />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Sections">
          {LINKS.map((l) => {
            const isActive = active === l.id;
            return (
              <Link
                key={l.id}
                href={l.href}
                aria-current={isActive ? "true" : undefined}
                className={`relative whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] transition-all duration-200 active:scale-[0.98] ${
                  isActive
                    ? "bg-[var(--ink-primary)]/[0.08] dark:bg-white/[0.11] text-[var(--ink-primary)] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    : "text-[var(--ink-secondary)] font-medium hover:bg-[var(--ink-primary)]/[0.04] dark:hover:bg-white/[0.06] hover:text-[var(--ink-primary)]"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <ThemeToggle compact />
          <span className="h-4 w-px bg-[var(--border-light)]" aria-hidden="true" />
          <div
            className="flex min-w-[162px] items-center justify-end gap-1.5"
            data-testid="nav-actions"
            data-auth={loading ? "loading" : signedIn ? "in" : "out"}
          >
            {loading ? null : signedIn ? (
              <>
                <Link
                  href="/app"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--brand-primary)] px-4 py-2 text-[13px] font-semibold text-white transition-all hover:bg-[var(--brand-hover)] active:scale-[0.98]"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dashboard</span>
                </Link>
                {isAdmin && (
                  <Link
                    href="/app/admin"
                    className="rounded-full px-3 py-2 text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--ink-primary)]/[0.05] hover:text-[var(--ink-primary)] transition-colors"
                  >
                    Admin
                  </Link>
                )}
                <AccountMenu />
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={(e) => {
                    if (onOpenLogin) {
                      e.preventDefault();
                      if (typeof window !== "undefined") window.history.pushState(null, "", "/login");
                      onOpenLogin();
                    }
                  }}
                  className="whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--ink-primary)]/[0.05] hover:text-[var(--ink-primary)]"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  onClick={(e) => {
                    if (onOpenSignup) {
                      e.preventDefault();
                      if (typeof window !== "undefined") window.history.pushState(null, "", "/signup");
                      onOpenSignup();
                    }
                  }}
                  className="whitespace-nowrap inline-flex items-center rounded-full bg-[var(--brand-primary)] px-4.5 py-2 text-[13px] font-semibold text-white transition-all hover:bg-[var(--brand-hover)] active:scale-[0.985] shadow-xs"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle compact />
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="grid h-11 w-11 place-items-center rounded-full border border-[var(--border-light)] bg-[var(--surface-0)]/80 text-[var(--ink-primary)] transition-transform active:scale-95"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            {open ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>
        </div>
      </div>

      {open && (
        <div
          id="mobile-menu"
          className="animate-fade-in mt-2.5 rounded-[1.75rem] glass-popover px-5 pb-6 pt-3 lg:hidden"
        >
          <nav className="flex flex-col text-base font-medium text-[var(--ink-primary)] divide-y divide-[var(--border-subtle)]" aria-label="Sections">
            {LINKS.map((l) => (
              <Link
                key={l.id}
                href={l.href}
                onClick={() => setOpen(false)}
                className="flex min-h-[46px] items-center justify-between py-2.5 hover:text-[var(--brand-ink)] transition-colors"
              >
                <span>{l.label}</span>
              </Link>
            ))}
          </nav>
          <div
            className="mt-4 flex flex-col gap-2.5"
            data-testid="mobile-nav-actions"
            data-auth={loading ? "loading" : signedIn ? "in" : "out"}
          >
            {loading ? null : signedIn ? (
              <>
                <Link href="/app" onClick={() => setOpen(false)} className="btn-primary h-12 w-full text-base">
                  Dashboard
                </Link>
                {isAdmin && (
                  <Link
                    href="/app/admin"
                    onClick={() => setOpen(false)}
                    className="flex h-12 items-center justify-center rounded-full border border-[var(--border-light)] bg-[var(--surface-0)]/70 text-base font-medium text-[var(--ink-primary)]"
                  >
                    Admin dashboard
                  </Link>
                )}
                <Link
                  href="/app/settings"
                  onClick={() => setOpen(false)}
                  className="flex h-12 items-center justify-center rounded-full border border-[var(--border-light)] bg-[var(--surface-0)]/70 text-base font-medium text-[var(--ink-primary)]"
                >
                  Account settings
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    setOpen(false);
                    await logout();
                    router.push("/");
                  }}
                  className="flex h-12 items-center justify-center rounded-full text-base font-medium text-[var(--ink-secondary)]"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/signup"
                  onClick={(e) => {
                    setOpen(false);
                    if (onOpenSignup) {
                      e.preventDefault();
                      if (typeof window !== "undefined") window.history.pushState(null, "", "/signup");
                      onOpenSignup();
                    }
                  }}
                  className="btn-primary h-12 w-full text-base"
                >
                  Sign up
                </Link>
                <Link
                  href="/login"
                  onClick={(e) => {
                    setOpen(false);
                    if (onOpenLogin) {
                      e.preventDefault();
                      if (typeof window !== "undefined") window.history.pushState(null, "", "/login");
                      onOpenLogin();
                    }
                  }}
                  className="flex h-12 items-center justify-center rounded-full border border-[var(--border-light)] bg-[var(--surface-0)]/70 text-base font-medium text-[var(--ink-primary)]"
                >
                  Log in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
