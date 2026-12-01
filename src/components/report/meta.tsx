import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  CircleSlash,
  HelpCircle,
  Info,
  Shield,
  ShieldAlert,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type {
  Assessment,
  CheckStatus,
  Confidence,
  LifecycleState,
  Provenance,
  Severity,
  VerificationCase,
} from "@/types/verification";

export interface AssessmentMeta {
  label: string;
  short: string;
  description: string;
  icon: LucideIcon;
  badge: string;
  dot: string;
  banner: string;
  iconColor: string;
  darkBadge: string;
}

export const ASSESSMENT_META: Record<Assessment, AssessmentMeta> = {
  HIGH_RISK: {
    label: "High Risk",
    short: "High risk",
    description: "Strong, relevant signals warrant caution.",
    icon: ShieldAlert,
    badge: "bg-[var(--status-risk-bg)] border-[var(--status-risk-border)] text-[var(--status-risk-text)]",
    dot: "bg-[var(--status-risk-icon)]",
    banner: "bg-[var(--status-risk-bg)] border-[var(--status-risk-border)] text-[var(--status-risk-text)]",
    iconColor: "text-[var(--status-risk-icon)]",
    darkBadge: "bg-[var(--status-risk-bg)] border-[var(--status-risk-border)] text-[var(--status-risk-text)]",
  },
  NEEDS_REVIEW: {
    label: "Needs Review",
    short: "Needs review",
    description: "Meaningful uncertainties need further investigation.",
    icon: AlertTriangle,
    badge: "bg-[var(--status-caution-bg)] border-[var(--status-caution-border)] text-[var(--status-caution-text)]",
    dot: "bg-[var(--status-caution-icon)]",
    banner: "bg-[var(--status-caution-bg)] border-[var(--status-caution-border)] text-[var(--status-caution-text)]",
    iconColor: "text-[var(--status-caution-icon)]",
    darkBadge: "bg-[var(--status-caution-bg)] border-[var(--status-caution-border)] text-[var(--status-caution-text)]",
  },
  LOWER_CONCERN: {
    label: "Lower Concern",
    short: "Lower concern",
    description: "Available evidence shows fewer material concerns. Not a guarantee of legitimacy.",
    icon: Shield,
    badge: "bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]",
    dot: "bg-[var(--status-safe-icon)]",
    banner: "bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]",
    iconColor: "text-[var(--status-safe-icon)]",
    darkBadge: "bg-[var(--status-safe-bg)] border-[var(--status-safe-border)] text-[var(--status-safe-text)]",
  },
  INSUFFICIENT_DATA: {
    label: "Insufficient Data",
    short: "Insufficient data",
    description: "Not enough evidence for a useful determination.",
    icon: HelpCircle,
    badge: "bg-[var(--status-neutral-bg)] border-[var(--status-neutral-border)] text-[var(--status-neutral-text)]",
    dot: "bg-[var(--status-neutral-icon)]",
    banner: "bg-[var(--surface-1)] border-[var(--border-medium)] text-[var(--ink-primary)]",
    iconColor: "text-[var(--ink-muted)]",
    darkBadge: "bg-[var(--status-neutral-bg)] border-[var(--status-neutral-border)] text-[var(--status-neutral-text)]",
  },
};

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  LOW: "Low confidence",
  MODERATE: "Moderate confidence",
  HIGH: "High confidence",
};

export const SEVERITY_META: Record<Severity, { label: string; badge: string; icon: LucideIcon; iconColor: string }> = {
  HIGH: {
    label: "High-severity signal",
    badge: "bg-[var(--status-risk-bg)] border-[var(--status-risk-border)] text-[var(--status-risk-text)]",
    icon: XCircle,
    iconColor: "text-[var(--status-risk-icon)]",
  },
  MEDIUM: {
    label: "Medium-severity signal",
    badge: "bg-[var(--status-caution-bg)] border-[var(--status-caution-border)] text-[var(--status-caution-text)]",
    icon: AlertTriangle,
    iconColor: "text-[var(--status-caution-icon)]",
  },
  LOW: {
    label: "Low-severity signal",
    badge: "bg-[var(--status-review-bg)] border-[var(--status-review-border)] text-[var(--status-review-text)]",
    icon: AlertTriangle,
    iconColor: "text-[var(--status-review-icon)]",
  },
  INFO: {
    label: "Observation",
    badge: "bg-[var(--status-neutral-bg)] border-[var(--status-neutral-border)] text-[var(--status-neutral-text)]",
    icon: Info,
    iconColor: "text-[var(--status-neutral-icon)]",
  },
};

export const CHECK_STATUS_META: Record<CheckStatus, { label: string; badge: string; icon: LucideIcon; iconColor: string }> = {
  COMPLETED: {
    label: "Completed",
    badge: "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border-[var(--status-safe-border)]",
    icon: CheckCircle2,
    iconColor: "text-[var(--status-safe-icon)]",
  },
  PARTIAL: {
    label: "Partial",
    badge: "bg-[var(--status-caution-bg)] text-[var(--status-caution-text)] border-[var(--status-caution-border)]",
    icon: CircleDashed,
    iconColor: "text-[var(--status-caution-icon)]",
  },
  UNAVAILABLE: {
    label: "Unavailable",
    badge: "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)] border-[var(--status-neutral-border)]",
    icon: CircleSlash,
    iconColor: "text-[var(--status-neutral-icon)]",
  },
  NOT_RUN: {
    label: "Not run",
    badge: "bg-[var(--surface-1)] text-[var(--ink-muted)] border-[var(--border-light)]",
    icon: CircleDashed,
    iconColor: "text-[var(--ink-muted)]",
  },
  FAILED: {
    label: "Failed",
    badge: "bg-[var(--status-risk-bg)] text-[var(--status-risk-text)] border-[var(--status-risk-border)]",
    icon: XCircle,
    iconColor: "text-[var(--status-risk-icon)]",
  },
};

export const PROVENANCE_LABEL: Record<Provenance, string> = {
  OFFICIAL: "Official source",
  REPUTABLE_INDEPENDENT: "Reputable independent source",
  USER_SUPPLIED: "From your submission",
  COMMUNITY_SUBMITTED: "Community-submitted",
  LOCAL_HEURISTIC: "Local heuristic",
};

export const LIFECYCLE_LABEL: Record<LifecycleState, string> = {
  QUEUED: "Queued",
  RUNNING: "Running",
  COMPLETED: "Completed",
  PARTIAL: "Partially completed",
  FAILED: "Failed",
  TIMEOUT: "Timed out",
  NEEDS_REVIEW: "Awaiting review",
};

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function caseTitle(c: VerificationCase): string {
  const s = c.submission;
  if (s.claimedCompany) return s.claimedCompany;
  if (s.documentName) return s.documentName;
  if (s.displayHostname) return s.displayHostname;
  if (s.textLength) return `Message check (${s.textLength} characters)`;
  return "Verification report";
}
