import React from "react";
import { CheckCircle2, AlertCircle, XCircle, Clock } from "lucide-react";

export type HealthStatus = "healthy" | "degraded" | "down" | "disabled" | "pending" | "configured";

export interface AdminHealthIndicatorProps {
  name: string;
  status: HealthStatus;
  statusLabel?: string;
  detail?: string;
  lastChecked?: string;
}

const HEALTH_CONFIG: Record<
  HealthStatus,
  { dot: string; text: string; bg: string; border: string; icon: typeof CheckCircle2 }
> = {
  healthy: {
    dot: "bg-[var(--status-safe-dot)]",
    text: "text-[var(--status-safe-text)]",
    bg: "bg-[var(--status-safe-bg)]",
    border: "border-[var(--status-safe-border)]",
    icon: CheckCircle2,
  },
  configured: {
    dot: "bg-[var(--brand-primary)]",
    text: "text-[var(--brand-primary)]",
    bg: "bg-[var(--surface-accent)]",
    border: "border-[var(--brand-primary)]/30",
    icon: CheckCircle2,
  },
  degraded: {
    dot: "bg-[var(--status-review-dot)]",
    text: "text-[var(--status-review-text)]",
    bg: "bg-[var(--status-review-bg)]",
    border: "border-[var(--status-review-border)]",
    icon: AlertCircle,
  },
  down: {
    dot: "bg-[var(--status-risk-dot)]",
    text: "text-[var(--status-risk-text)]",
    bg: "bg-[var(--status-risk-bg)]",
    border: "border-[var(--status-risk-border)]",
    icon: XCircle,
  },
  disabled: {
    dot: "bg-[var(--status-insufficient-dot)]",
    text: "text-[var(--status-insufficient-text)]",
    bg: "bg-[var(--status-insufficient-bg)]",
    border: "border-[var(--status-insufficient-border)]",
    icon: Clock,
  },
  pending: {
    dot: "bg-[var(--brand-primary)]",
    text: "text-[var(--brand-primary)]",
    bg: "bg-[var(--surface-accent)]",
    border: "border-[var(--brand-primary)]/30",
    icon: Clock,
  },
};

export function AdminHealthIndicator({
  name,
  status,
  statusLabel,
  detail,
  lastChecked,
}: AdminHealthIndicatorProps) {
  const cfg = HEALTH_CONFIG[status];
  const Icon = cfg.icon;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-[var(--border-light)] bg-[var(--surface-0)] gap-3">
      <div className="space-y-0.5 min-w-0">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${cfg.dot} shrink-0`} aria-hidden="true" />
          <h4 className="text-sm font-semibold text-[var(--ink-primary)] truncate">{name}</h4>
        </div>
        {detail && <p className="text-xs text-[var(--ink-secondary)] pl-4">{detail}</p>}
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-center pl-4 sm:pl-0 shrink-0">
        {lastChecked && (
          <span className="text-xs font-mono text-[var(--ink-muted)]">
            {lastChecked}
          </span>
        )}
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${cfg.bg} ${cfg.text} ${cfg.border}`}
        >
          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{statusLabel || status}</span>
        </span>
      </div>
    </div>
  );
}
