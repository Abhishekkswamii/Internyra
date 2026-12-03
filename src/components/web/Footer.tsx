import React from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--canvas)] py-10 text-[var(--ink-secondary)]">
      <div className="editorial-width flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-6">
          <Logo variant="full" size="sm" />
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            <Link href="/app" className="transition-colors hover:text-[var(--ink-primary)]">Workspace</Link>
            <Link href="/app/verify" className="transition-colors hover:text-[var(--ink-primary)]">New inspection</Link>
            <Link href="/privacy" className="transition-colors hover:text-[var(--ink-primary)]">Privacy</Link>
            <Link href="/terms" className="transition-colors hover:text-[var(--ink-primary)]">Terms</Link>
          </nav>
        </div>
        <p className="text-xs text-[var(--ink-muted)]">
          &copy; 2026 Internyra. Not affiliated with any employer or platform.
        </p>
      </div>
    </footer>
  );
}
