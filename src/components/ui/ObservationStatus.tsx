import React from "react";
import { InternyraMark, type MarkState } from "@/components/brand/InternyraMark";
import type { InspectionStatus } from "@/lib/store/types";
import { STATUS_LABEL, type ResearchStatus } from "@/lib/research/types";

export interface ObservationStatusProps {
  inspectionStatus?: InspectionStatus;
  researchStatus?: ResearchStatus;
  size?: "sm" | "md";
}

interface Config {
  label: string;
  markState: MarkState;
  style: string;
}

export function ObservationStatus({
  inspectionStatus,
  researchStatus,
  size = "md",
}: ObservationStatusProps) {
  let cfg: Config;

  if (researchStatus) {
    switch (researchStatus) {
      case "no_major_red_flags_found":
        cfg = {
          label: STATUS_LABEL[researchStatus],
          markState: "static",
          style: "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border-[var(--status-safe-border)]",
        };
        break;
      case "suspicious_indicators_found":
        cfg = {
          label: STATUS_LABEL[researchStatus],
          markState: "attention",
          style: "bg-[var(--status-risk-bg)] text-[var(--status-risk-text)] border-[var(--status-risk-border)]",
        };
        break;
      case "needs_caution":
        cfg = {
          label: STATUS_LABEL[researchStatus],
          markState: "attention",
          style: "bg-[var(--status-review-bg)] text-[var(--status-review-text)] border-[var(--status-review-border)]",
        };
        break;
      default:
        cfg = {
          label: STATUS_LABEL[researchStatus],
          markState: "idle",
          style: "bg-[var(--status-insufficient-bg)] text-[var(--status-insufficient-text)] border-[var(--status-insufficient-border)]",
        };
        break;
    }
  } else {
    switch (inspectionStatus) {
      case "running":
        cfg = {
          label: "Investigating",
          markState: "scanning",
          style: "bg-[var(--surface-accent)] text-[var(--brand-secondary)] border-[var(--brand-primary)]/30",
        };
        break;
      case "queued":
        cfg = {
          label: "Queued",
          markState: "idle",
          style: "bg-[var(--surface-blue)] text-[var(--ink-secondary)] border-[var(--border-light)]",
        };
        break;
      case "failed":
        cfg = {
          label: "Did not complete",
          markState: "attention",
          style: "bg-[var(--status-risk-bg)] text-[var(--status-risk-text)] border-[var(--status-risk-border)]",
        };
        break;
      case "completed":
        cfg = {
          label: "Examined",
          markState: "static",
          style: "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border-[var(--status-safe-border)]",
        };
        break;
      default:
        cfg = {
          label: "Pending sign-in",
          markState: "idle",
          style: "bg-[var(--status-insufficient-bg)] text-[var(--status-insufficient-text)] border-[var(--status-insufficient-border)]",
        };
    }
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium leading-none whitespace-nowrap ${
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      } ${cfg.style}`}
    >
      <InternyraMark size={16} state={cfg.markState} />
      <span>{cfg.label}</span>
    </span>
  );
}
