import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export interface AppPageHeaderProps {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  actions?: React.ReactNode;
  eyebrow?: string;
}

export function AppPageHeader({
  title,
  description,
  badge,
  backHref,
  backLabel = "Back",
  actions,
  eyebrow,
}: AppPageHeaderProps) {
  return (
    <header className="space-y-2.5 pb-5 border-b border-[var(--border-subtle)]">
      {backHref && (
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--brand-ink)] transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1 min-w-0">
          {eyebrow && (
            <p className="eyebrow mb-1">
              {eyebrow}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="display text-[clamp(1.5rem,3vw,2rem)] !leading-[1.1] text-[var(--ink-primary)]">
              {title}
            </h1>
            {badge}
          </div>
          {description && (
            <p className="text-sm text-[var(--ink-secondary)] max-w-2xl leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
