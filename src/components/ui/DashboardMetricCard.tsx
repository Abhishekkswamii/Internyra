import React from "react";
import { type LucideIcon } from "lucide-react";

export interface MetricCardProps {
  label: string;
  value: number | string;
  sublabel?: string;
  icon?: LucideIcon;
  variant?: "neutral" | "safe" | "caution" | "risk" | "brand";
  testId?: string;
  loading?: boolean;
}

const VARIANT_STYLES = {
  neutral: {
    border: "border-[var(--border-light)]",
    iconColor: "text-[var(--ink-muted)]",
    valueColor: "text-[var(--ink-primary)]",
  },
  safe: {
    border: "border-[var(--border-light)]",
    iconColor: "text-[var(--status-safe-text)]",
    valueColor: "text-[var(--status-safe-text)]",
  },
  caution: {
    border: "border-[var(--border-light)]",
    iconColor: "text-[var(--status-review-text)]",
    valueColor: "text-[var(--status-review-text)]",
  },
  risk: {
    border: "border-[var(--border-light)]",
    iconColor: "text-[var(--status-risk-text)]",
    valueColor: "text-[var(--status-risk-text)]",
  },
  brand: {
    border: "border-[var(--border-light)]",
    iconColor: "text-[var(--brand-primary)]",
    valueColor: "text-[var(--brand-primary)]",
  },
};

export function DashboardMetricCard({
  label,
  value,
  sublabel,
  icon: Icon,
  variant = "neutral",
  testId,
  loading = false,
}: MetricCardProps) {
  const styles = VARIANT_STYLES[variant];
  const isUnavailable = value === "Unavailable";

  return (
    <div
      className={`rounded-xl border ${styles.border} bg-[var(--surface-0)] p-4 sm:p-5 transition-colors`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--ink-secondary)] truncate">
          {label}
        </span>
        {Icon && <Icon className={`w-4 h-4 ${styles.iconColor} shrink-0`} aria-hidden="true" />}
      </div>

      <div className="mt-2.5 flex items-baseline gap-2">
        <span
          className={`tabular-nums tracking-tight font-semibold ${
            isUnavailable ? "text-base text-[var(--status-review-text)]" : `text-2xl sm:text-3xl ${styles.valueColor}`
          }`}
          data-testid={testId}
        >
          {loading ? "–" : value}
        </span>
      </div>

      {sublabel && (
        <p className="mt-1 text-xs text-[var(--ink-muted)] truncate">
          {sublabel}
        </p>
      )}
    </div>
  );
}
