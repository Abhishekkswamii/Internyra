import React from "react";
import Link from "next/link";
import { type LucideIcon } from "lucide-react";
import { InternyraMark } from "@/components/brand/InternyraMark";

export interface EmptyStateProps {
  icon?: LucideIcon;
  imageSrc?: string;
  imageAlt?: string;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
  onAction?: () => void;
  testId?: string;
}

export function EmptyState({
  icon: Icon,
  imageSrc,
  imageAlt = "",
  title,
  description,
  actionHref,
  actionLabel,
  onAction,
  testId = "empty-state",
}: EmptyStateProps) {
  const ctaClass =
    "inline-flex items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-all hover:bg-[var(--brand-hover)] active:scale-[0.985] shadow-xs";

  return (
    <div
      className="glass-card p-8 sm:p-12 text-center max-w-xl mx-auto space-y-5"
      data-testid={testId}
    >
      {imageSrc ? (
        <div
          className="mx-auto w-24 h-24 rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface-1)]"
          aria-hidden={!imageAlt}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt={imageAlt}
            width={96}
            height={96}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div
          className="mx-auto grid place-items-center w-14 h-14 rounded-full bg-[var(--surface-1)] border border-[var(--border-light)] text-[var(--brand-ink)]"
          aria-hidden="true"
        >
          {Icon ? <Icon className="w-6 h-6" /> : <InternyraMark size={28} state="idle" />}
        </div>
      )}

      <div className="space-y-1.5">
        <h3 className="text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
          {title}
        </h3>
        <p className="text-sm text-[var(--ink-secondary)] max-w-md mx-auto leading-relaxed">
          {description}
        </p>
      </div>

      {(actionHref || onAction) && actionLabel && (
        <div className="pt-1">
          {actionHref ? (
            <Link href={actionHref} className={ctaClass}>
              {actionLabel}
            </Link>
          ) : (
            <button type="button" onClick={onAction} className={ctaClass}>
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
