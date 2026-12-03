"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  Briefcase,
  UserCheck,
  Link2,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  ExternalLink,
  Globe,
  ChevronDown,
  ChevronUp,
  RotateCw,
  ArrowRight,
  Lock,
  ListChecks,
} from "lucide-react";
import { STATUS_LABEL, type ResearchReport, type ResearchSource, type ResearchStatus } from "@/lib/research/types";
import type { InspectionRecord } from "@/lib/store/types";
import { InternyraMark } from "@/components/brand/InternyraMark";
import { buildFivePointSummary, type ExecutivePoint } from "./executive-summary";

const BANNER_META: Record<ResearchStatus, string> = {
  suspicious_indicators_found: "border-[var(--status-risk-border)] bg-[var(--status-risk-bg)]",
  needs_caution: "border-[var(--status-caution-border)] bg-[var(--status-caution-bg)]",
  insufficient_evidence: "border-[var(--border-light)] bg-[var(--surface-0)]",
  no_major_red_flags_found: "border-[var(--status-safe-border)] bg-[var(--status-safe-bg)]",
};

const STATUS_PILL: Record<ResearchStatus, string> = {
  suspicious_indicators_found: "bg-[var(--status-risk-bg)] text-[var(--status-risk-text)] border-[var(--status-risk-border)]",
  needs_caution: "bg-[var(--status-caution-bg)] text-[var(--status-caution-text)] border-[var(--status-caution-border)]",
  insufficient_evidence: "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)] border-[var(--status-neutral-border)]",
  no_major_red_flags_found: "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border-[var(--status-safe-border)]",
};

const REPORT_STATE_META: Record<string, { label: string; style: string }> = {
  completed: {
    label: "Completed",
    style: "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border-[var(--status-safe-border)]",
  },
  partial: {
    label: "Partial coverage",
    style: "bg-[var(--status-review-bg)] text-[var(--status-review-text)] border-[var(--status-review-border)]",
  },
  needs_review: {
    label: "Needs caution review",
    style: "bg-[var(--status-risk-bg)] text-[var(--status-risk-text)] border-[var(--status-risk-border)]",
  },
  source_unavailable: {
    label: "Target source unavailable",
    style: "bg-[var(--status-caution-bg)] text-[var(--status-caution-text)] border-[var(--status-caution-border)]",
  },
  validation_failed: {
    label: "Validation failed",
    style: "bg-[var(--status-risk-bg)] text-[var(--status-risk-text)] border-[var(--status-risk-border)]",
  },
  provider_unavailable: {
    label: "Provider unavailable",
    style: "bg-[var(--status-risk-bg)] text-[var(--status-risk-text)] border-[var(--status-risk-border)]",
  },
};

const SEV_META = {
  low: { label: "Low", cls: "bg-[var(--surface-2)] text-[var(--ink-secondary)] border-[var(--border-light)]" },
  moderate: { label: "Moderate", cls: "bg-[var(--status-caution-bg)] text-[var(--status-caution-text)] border-[var(--status-caution-border)]" },
  high: { label: "High", cls: "bg-[var(--status-risk-bg)] text-[var(--status-risk-text)] border-[var(--status-risk-border)]" },
} as const;

const TIER_META: Record<number, { label: string; badge: string }> = {
  1: {
    label: "Tier 1 · Official / Primary",
    badge: "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)] border-[var(--status-safe-border)]",
  },
  2: {
    label: "Tier 2 · Directory / Academic",
    badge: "bg-[var(--surface-accent)] text-[var(--brand-primary)] border-[var(--brand-primary)]/25",
  },
  3: {
    label: "Tier 3 · Community / Anecdotal",
    badge: "bg-[var(--status-review-bg)] text-[var(--status-review-text)] border-[var(--status-review-border)]",
  },
  4: {
    label: "Tier 4 · Submitted / Unverified",
    badge: "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)] border-[var(--status-neutral-border)]",
  },
};

const POINT_TONE: Record<ExecutivePoint["tone"], string> = {
  neutral: "bg-[var(--surface-2)] text-[var(--ink-secondary)]",
  positive: "bg-[var(--status-safe-bg)] text-[var(--status-safe-text)]",
  caution: "bg-[var(--status-caution-bg)] text-[var(--status-caution-text)]",
  risk: "bg-[var(--status-risk-bg)] text-[var(--status-risk-text)]",
};

type FindingTab = "facts" | "contradictions" | "risks" | "claims" | "inferences";

function formatAge(seconds?: number): string | null {
  if (seconds === undefined) return null;
  if (seconds < 60) return `${seconds}s old`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m old`;
  return `${Math.floor(seconds / 3600)}h old`;
}

function sourceTitleUrl(
  srcMap: Map<string, ResearchSource>,
  fact: ResearchReport["facts"][number]
): { url?: string; host: string } {
  const matched =
    (fact.sourceId ? srcMap.get(fact.sourceId) : undefined) ??
    (fact.sourceUrl ? srcMap.get(fact.sourceUrl) : undefined);
  const url = fact.sourceUrl ?? matched?.url;
  if (!url) return { host: "Source" };
  try {
    return { url, host: new URL(url).hostname };
  } catch {
    return { url, host: url };
  }
}

export function ResearchPanel({
  research,
  inspection,
  onRefresh,
  refreshing,
  mode = "student",
}: {
  research: ResearchReport;
  inspection: Partial<InspectionRecord>;
  onRefresh?: () => void;
  refreshing?: boolean;
  mode?: "student" | "admin";
}) {
  const [findingTab, setFindingTab] = useState<FindingTab>(
    research.facts.length > 0
      ? "facts"
      : research.riskIndicators.length > 0
        ? "risks"
        : research.submittedClaims.length > 0 || (research.unverifiedClaims?.length ?? 0) > 0
          ? "claims"
          : "inferences"
  );
  const [coverageOpen, setCoverageOpen] = useState(mode === "admin");

  const srcByKey = new Map<string, ResearchSource>();
  for (const s of research.sources) {
    if (s.id) srcByKey.set(s.id, s);
    srcByKey.set(s.url, s);
  }

  const fivePoints = useMemo(() => buildFivePointSummary(research), [research]);
  const stateBadge = REPORT_STATE_META[research.reportState ?? "completed"] ?? REPORT_STATE_META.completed;
  const ageText = formatAge(inspection.cacheAgeSeconds);
  const contradictions = research.contradictions ?? [];
  const unverifiedClaims = research.unverifiedClaims ?? [];
  const opportunity = research.opportunityProfile;
  const linkTrace = research.linkInvestigation;
  const coverage = research.coverage;

  const findingTabs: { id: FindingTab; label: string; count: number }[] = [
    { id: "facts", label: "Confirmed facts", count: research.facts.length },
    { id: "contradictions", label: "Contradictions", count: contradictions.length },
    { id: "risks", label: "Caution signals", count: research.riskIndicators.length },
    {
      id: "claims",
      label: "Submitted & unverified claims",
      count: research.submittedClaims.length + unverifiedClaims.length + research.feeOrPaymentRequests.length,
    },
    { id: "inferences", label: "Inferences & unknowns", count: research.inferences.length + research.unknowns.length },
  ];

  const primaryTitle =
    opportunity?.programName ||
    research.company.name ||
    research.role ||
    linkTrace?.pageTitle ||
    "Internship Investigation Report";

  return (
    <div className="space-y-6" data-testid="research-panel">
      {/* 1. Calm Executive Header */}
      <section className={`rounded-2xl border p-5 sm:p-7 space-y-4 ${BANNER_META[research.status]}`}>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_PILL[research.status]}`}
                data-testid="research-status"
              >
                <InternyraMark
                  size={16}
                  state={
                    research.status === "no_major_red_flags_found"
                      ? "static"
                      : research.status === "insufficient_evidence"
                        ? "idle"
                        : "attention"
                  }
                />
                {STATUS_LABEL[research.status]}
              </span>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${stateBadge.style}`}>
                {stateBadge.label}
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--surface-0)] text-[var(--ink-secondary)] border border-[var(--border-light)]">
                Confidence: {research.confidence}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--ink-primary)] break-words">
              {primaryTitle}
            </h1>

            {research.company.name && primaryTitle !== research.company.name && (
              <p className="text-sm font-medium text-[var(--ink-secondary)]">
                {research.company.name}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="rounded-xl bg-[var(--surface-0)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] border border-[var(--border-light)]">
              {inspection.fromCache ? `Cached${ageText ? ` (${ageText})` : ""}` : "Fresh check"}
            </span>
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-primary)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-50 transition-all active:scale-[0.98] shadow-xs"
              >
                <RotateCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
                <span>{refreshing ? "Running fresh search…" : "Run fresh search"}</span>
              </button>
            )}
          </div>
        </div>

        <p className="text-sm sm:text-base leading-relaxed text-[var(--ink-primary)]">
          {research.summary}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--ink-secondary)]">
          <span>
            Evidence-linked research from {research.webSearchUsed ? `${research.sources.length} public web source${research.sources.length === 1 ? "" : "s"}` : "submitted content only"} — not an official endorsement.
          </span>
          {research.droppedUnsupportedFacts > 0 && (
            <span className="font-medium">{research.droppedUnsupportedFacts} unverified statement(s) withheld</span>
          )}
        </div>
      </section>

      {/* Partial / Missing-Evidence Alert */}
      {(research.reportState === "source_unavailable" || coverage?.budgetBlocked) && (
        <div className="rounded-2xl border border-[var(--status-caution-border)] bg-[var(--status-caution-bg)] p-4 flex items-start gap-3 text-xs sm:text-sm text-[var(--status-caution-text)]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--status-caution-icon)]" />
          <div className="space-y-1">
            <p className="font-semibold">Limited external evidence retrieved</p>
            <p>
              {coverage?.budgetBlocked
                ? coverage.budgetReason ?? "External web search quota was reached; only direct target checks ran."
                : "The target link or external sources could not be fully fetched. Review missing evidence and next steps before sharing personal data."}
            </p>
          </div>
        </div>
      )}

      {/* 2. Five-Point Executive Summary (open editorial brief section) */}
      {fivePoints.length > 0 && (
        <section
          className="border-y border-[var(--border-light)] py-6 space-y-4"
          aria-labelledby="exec-summary-heading"
          data-testid="five-point-summary"
        >
          <div className="flex items-center justify-between gap-2 pb-1">
            <div className="flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
              <h2 id="exec-summary-heading" className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
                Key takeaways at a glance
              </h2>
            </div>
            <span className="text-xs text-[var(--ink-muted)] tabular-nums">
              {fivePoints.length} {fivePoints.length === 1 ? "point" : "points"}
            </span>
          </div>

          <ol className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {fivePoints.map((pt, idx) => (
              <li key={pt.id} className="py-3.5 flex items-start gap-3.5 max-w-3xl">
                <span
                  className={`mt-0.5 grid place-items-center w-6 h-6 rounded-full text-xs font-semibold tabular-nums shrink-0 ${POINT_TONE[pt.tone]}`}
                >
                  {idx + 1}
                </span>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold text-[var(--ink-muted)]">{pt.label}</p>
                  <p className="text-sm text-[var(--ink-primary)] leading-relaxed">{pt.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* 3. Structured Entity Profiles (Company, Opportunity, Recruiter — unified 3-column specification ledger) */}
      <section className="glass-card grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)] overflow-hidden">
        {/* Company Profile */}
        <div className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5">
            <Building2 className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Company profile</h3>
          </div>
          <div className="space-y-2 text-xs sm:text-sm text-[var(--ink-secondary)]">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">{research.company.name || "Not identified"}</p>
            {research.company.websitePresence && (
              <span className="inline-block rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-xs font-medium text-[var(--ink-primary)]">
                {research.company.websitePresence.replace(/_/g, " ")}
              </span>
            )}
            {research.company.officialUrl ? (
              <p className="break-all text-xs">
                Official site:{" "}
                <a
                  href={research.company.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--brand-ink)] hover:underline font-mono inline-flex items-center gap-1"
                >
                  <span>{research.company.officialUrl}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </p>
            ) : (
              <p className="text-xs text-[var(--ink-muted)]">No corroborated official company site established.</p>
            )}
            {research.company.headquarters && <p className="text-xs">Location: {research.company.headquarters}</p>}
            {research.company.industry && <p className="text-xs">Sector: {research.company.industry}</p>}
            {research.company.registrationOrCorporateSignals && (
              <p className="text-xs bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-lg p-2.5">
                {research.company.registrationOrCorporateSignals}
              </p>
            )}
            {research.company.summary && <p className="text-xs leading-relaxed">{research.company.summary}</p>}
          </div>
        </div>

        {/* Opportunity Profile */}
        <div className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5">
            <Briefcase className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Opportunity profile</h3>
          </div>
          <div className="space-y-2 text-xs text-[var(--ink-secondary)]">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              {opportunity?.programName || research.role || "Role not specified"}
            </p>
            {research.role && opportunity?.programName && <p>Role: {research.role}</p>}
            {opportunity?.format && <p>Format: {opportunity.format}</p>}
            {opportunity?.applicationChannel && <p>Channel: {opportunity.applicationChannel}</p>}
            {opportunity?.compensationOrFeeSummary && <p>Compensation / fee: {opportunity.compensationOrFeeSummary}</p>}
            {opportunity?.accreditedBodyMentioned && (
              <div className="rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] p-2.5 space-y-1">
                <p className="font-semibold text-[var(--ink-primary)]">
                  Claimed affiliation: {opportunity.accreditedBodyMentioned}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Corroboration: {(opportunity.accreditationCorroboration ?? "unverified").replace(/_/g, " ")}
                </p>
              </div>
            )}
            {research.feeOrPaymentRequests.length > 0 && (
              <div className="rounded-lg bg-[var(--status-risk-bg)] border border-[var(--status-risk-border)] p-2.5 text-[var(--status-risk-text)]">
                <p className="font-semibold text-xs">Payment or fee mentioned</p>
                <ul className="list-disc pl-4 mt-1 space-y-0.5">
                  {research.feeOrPaymentRequests.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Recruiter & Channel */}
        <div className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5">
            <UserCheck className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Recruiter &amp; channel</h3>
          </div>
          <div className="space-y-2 text-xs text-[var(--ink-secondary)]">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">{research.recruiter.name || "Not identified"}</p>
            <span className="inline-block rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-xs font-medium text-[var(--ink-primary)]">
              {research.recruiter.corroboration.replace(/_/g, " ")}
            </span>
            {research.recruiter.channelType && (
              <p>Channel type: {research.recruiter.channelType.replace(/_/g, " ")}</p>
            )}
            {research.recruiter.contact && <p className="break-all font-mono">{research.recruiter.contact}</p>}
            {research.recruiter.notes && <p className="leading-relaxed">{research.recruiter.notes}</p>}
          </div>
        </div>
      </section>

      {/* 4. Website & Redirect Investigation */}
      {linkTrace && linkTrace.submittedUrl && (
        <section
          className="glass-card p-5 sm:p-6 space-y-4"
          data-testid="link-investigation"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
              <h3 className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
                Link &amp; destination trace
              </h3>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-medium">
              {linkTrace.shortenerUsed && (
                <span className="rounded-md bg-[var(--status-review-bg)] text-[var(--status-review-text)] border border-[var(--status-review-border)] px-2.5 py-0.5">
                  URL shortener detected
                </span>
              )}
              {linkTrace.thirdPartyFormHosted && (
                <span className="rounded-md bg-[var(--status-review-bg)] text-[var(--status-review-text)] border border-[var(--status-review-border)] px-2.5 py-0.5">
                  Third-party form / platform
                </span>
              )}
              <span className="rounded-md bg-[var(--surface-2)] text-[var(--ink-primary)] px-2.5 py-0.5">
                Domain alignment: {linkTrace.domainAlignment.replace(/_/g, " ")}
              </span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 text-xs">
            <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-3.5 space-y-1">
              <p className="font-medium text-[var(--ink-muted)]">Submitted URL</p>
              <p className="font-mono text-[var(--ink-primary)] break-all">{linkTrace.submittedUrl}</p>
            </div>
            <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-3.5 space-y-1">
              <p className="font-medium text-[var(--ink-muted)]">Resolved final destination</p>
              <p className="font-mono text-[var(--ink-primary)] break-all">{linkTrace.finalUrl || "Unavailable"}</p>
              {linkTrace.pageTitle && <p className="text-[var(--ink-secondary)]">Page title: {linkTrace.pageTitle}</p>}
            </div>
          </div>

          {linkTrace.redirectChain.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--ink-muted)]">Observed redirect chain</p>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                {linkTrace.redirectChain.map((hop, idx) => (
                  <span
                    key={`${hop.url}-${idx}`}
                    className="inline-flex flex-wrap items-center gap-1.5 rounded-lg bg-[var(--surface-1)] border border-[var(--border-light)] px-2.5 py-1 max-w-full"
                  >
                    <span className="font-semibold text-[var(--brand-ink)] shrink-0">{hop.statusCode}</span>
                    <span className="truncate max-w-[140px] sm:max-w-[200px] text-[var(--ink-secondary)]">{hop.url}</span>
                    <ArrowRight className="w-3 h-3 text-[var(--ink-muted)] shrink-0" />
                    <span className="font-semibold text-[var(--ink-primary)] break-all">{hop.destinationHost}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {linkTrace.fetchStatus === "failed" && linkTrace.fetchError && (
            <p className="text-xs text-[var(--status-caution-text)]">
              Target retrieval note: {linkTrace.fetchError} ({linkTrace.fetchCode ?? "failed"})
            </p>
          )}
        </section>
      )}

      {/* 5. Categorized Evidence & Findings */}
      <section className="glass-card p-5 sm:p-6 space-y-5">
        <div
          className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] pb-3"
          role="tablist"
          aria-label="Investigation findings categories"
        >
          {findingTabs.map((tab) => {
            const active = findingTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFindingTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--surface-accent)] text-[var(--brand-secondary)] font-semibold"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        {findingTab === "facts" && (
          <div className="space-y-3" data-testid="research-facts">
            {research.facts.length === 0 ? (
              <p className="text-xs sm:text-sm text-[var(--ink-muted)] py-2">
                No factual claims with matching verbatim source quotes were corroborated. Review Caution Signals, Unverified Claims, and Sources below.
              </p>
            ) : (
              research.facts.map((f, idx) => {
                const src = sourceTitleUrl(srcByKey, f);
                return (
                  <div
                    key={`${f.statement}-${idx}`}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-4 space-y-2.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[var(--status-safe-icon)] shrink-0 mt-0.5" />
                      <p className="text-sm font-semibold text-[var(--ink-primary)] leading-relaxed">{f.statement}</p>
                    </div>
                    <blockquote className="ml-6 rounded-lg bg-[var(--surface-0)] border-l-2 border-[var(--brand-primary)] px-3.5 py-2.5 text-[13px] sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
                      &ldquo;{f.quote}&rdquo;
                    </blockquote>
                    {src.url && (
                      <div className="ml-6 flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                        <span>Source:</span>
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--brand-ink)] hover:underline inline-flex items-center gap-1 break-all font-mono"
                        >
                          <span>{src.host}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {findingTab === "contradictions" && (
          <div className="space-y-3">
            {contradictions.length === 0 ? (
              <p className="text-xs sm:text-sm text-[var(--ink-muted)] py-2">
                No direct contradictions observed against retrieved public sources.
              </p>
            ) : (
              contradictions.map((c, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-4 space-y-1.5 text-xs sm:text-sm"
                >
                  <p className="font-semibold text-[var(--status-risk-text)]">Claim: {c.claim}</p>
                  <p className="text-[var(--ink-primary)]">Observed conflict: {c.finding}</p>
                  {c.sourceUrl && (
                    <a
                      href={c.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-[var(--brand-ink)] hover:underline"
                    >
                      <span>Inspect source</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {findingTab === "risks" && (
          <div className="space-y-3">
            {research.riskIndicators.length === 0 ? (
              <p className="text-xs sm:text-sm text-[var(--ink-muted)] py-2">
                No explicit caution or fraud risk indicators extracted.
              </p>
            ) : (
              research.riskIndicators.map((r, idx) => {
                const sv = SEV_META[r.severity] ?? SEV_META.moderate;
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-4 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-xs sm:text-sm font-medium text-[var(--ink-primary)]">{r.indicator}</p>
                      <p className="text-xs text-[var(--ink-muted)]">Basis: {r.basis.replace(/_/g, " ")}</p>
                    </div>
                    <span className={`shrink-0 rounded-md border px-2.5 py-0.5 text-xs font-semibold ${sv.cls}`}>
                      {sv.label}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}

        {findingTab === "claims" && (
          <div className="grid gap-5 sm:grid-cols-2 text-xs sm:text-sm">
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-[var(--ink-secondary)]">Submitted claims</h4>
              {research.submittedClaims.length === 0 ? (
                <p className="text-[var(--ink-muted)]">None listed.</p>
              ) : (
                <ul className="space-y-1.5 list-disc pl-4 text-[var(--ink-secondary)]">
                  {research.submittedClaims.map((c) => <li key={c}>{c}</li>)}
                </ul>
              )}
            </div>
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-[var(--ink-secondary)]">Uncorroborated claims</h4>
              {unverifiedClaims.length === 0 ? (
                <p className="text-[var(--ink-muted)]">None highlighted separately.</p>
              ) : (
                <ul className="space-y-1.5 list-disc pl-4 text-[var(--ink-secondary)]">
                  {unverifiedClaims.map((c) => <li key={c}>{c}</li>)}
                </ul>
              )}
            </div>
          </div>
        )}

        {findingTab === "inferences" && (
          <div className="space-y-5 text-xs sm:text-sm">
            {research.inferences.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[var(--ink-secondary)]">Reasoned inferences</h4>
                <div className="space-y-2">
                  {research.inferences.map((inf, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3.5 space-y-1"
                    >
                      <p className="font-semibold text-[var(--ink-primary)]">{inf.statement}</p>
                      <p className="text-xs text-[var(--ink-muted)]">Basis: {inf.basis}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold text-[var(--ink-secondary)]">Open unknowns</h4>
                <ul className="list-disc pl-4 space-y-1 text-[var(--ink-secondary)]">
                  {research.unknowns.length
                    ? research.unknowns.map((u) => <li key={u}>{u}</li>)
                    : <li className="list-none text-[var(--ink-muted)]">None recorded.</li>}
                </ul>
              </div>
              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold text-[var(--ink-secondary)]">Missing evidence</h4>
                <ul className="list-disc pl-4 space-y-1 text-[var(--ink-secondary)]">
                  {research.missingEvidence.length
                    ? research.missingEvidence.map((m) => <li key={m}>{m}</li>)
                    : <li className="list-none text-[var(--ink-muted)]">None recorded.</li>}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 6. Sources Reviewed */}
      <section
        className="glass-card p-5 sm:p-6 space-y-4"
        data-testid="research-sources"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
            <h3 className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
              Sources reviewed ({research.sources.length})
            </h3>
          </div>
          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
            {research.sources.filter((s) => s.retrievalOutcome === "retrieved").length} retrieved full pages
          </span>
        </div>

        {research.sources.length === 0 ? (
          <p className="text-xs sm:text-sm text-[var(--ink-muted)]">
            No external public web pages could be retrieved for this run.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {research.sources.map((s, idx) => {
              const tier = TIER_META[s.trustTier ?? (s.origin === "retrieved_page" ? 2 : 3)];
              return (
                <div key={`${s.url}-${idx}`} className="py-4 first:pt-1 last:pb-1 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${tier.badge}`}>
                        {tier.label}
                      </span>
                      {s.anecdotal && (
                        <span className="rounded-md bg-[var(--status-review-bg)] text-[var(--status-review-text)] border border-[var(--status-review-border)] px-2 py-0.5 text-xs">
                          Anecdotal — uncorroborated
                        </span>
                      )}
                      {s.retrievalOutcome && (
                        <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-xs text-[var(--ink-secondary)]">
                          {s.retrievalOutcome.replace(/_/g, " ")}
                          {s.httpStatus ? ` · HTTP ${s.httpStatus}` : ""}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[var(--ink-muted)]">
                      {s.origin.replace(/_/g, " ")}
                    </span>
                  </div>

                  <p className="text-sm sm:text-[15px] font-semibold text-[var(--ink-primary)] break-words">{s.title}</p>
                  {s.excerpt && <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed line-clamp-3">{s.excerpt}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-[var(--brand-ink)] hover:underline break-all"
                    >
                      <span>{s.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                    {s.domain && <span className="font-mono text-xs text-[var(--ink-muted)]">{s.domain}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 7. Next Recommended Actions */}
      {research.nextSteps.length > 0 && (
        <section className="glass-card p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
            <h3 className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
              Recommended next steps
            </h3>
          </div>
          <ol className="space-y-2 list-decimal pl-5 text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
            {research.nextSteps.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <p className="text-xs text-[var(--ink-muted)] flex items-center gap-1.5 pt-3 border-t border-[var(--border-subtle)]">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Private to your Internyra account; anonymized operational telemetry supports service health.</span>
          </p>
        </section>
      )}

      {/* 8. Technical Coverage & Diagnostics (Collapsed by default for students) */}
      <section className="glass-card overflow-hidden">
        <button
          type="button"
          onClick={() => setCoverageOpen((o) => !o)}
          aria-expanded={coverageOpen}
          className="w-full px-5 sm:px-6 py-4 flex items-center justify-between text-left hover:bg-[var(--surface-1)] transition-colors"
        >
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
            <span className="text-sm font-medium text-[var(--ink-primary)]">
              Technical diagnostics &amp; research coverage
            </span>
          </div>
          {coverageOpen ? <ChevronUp className="w-4 h-4 text-[var(--ink-muted)]" /> : <ChevronDown className="w-4 h-4 text-[var(--ink-muted)]" />}
        </button>

        {coverageOpen && (
          <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-[var(--border-subtle)] space-y-4 text-xs text-[var(--ink-secondary)]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[var(--surface-1)] p-3 border border-[var(--border-subtle)]">
                <p className="text-[var(--ink-muted)]">Provider / model</p>
                <p className="font-mono font-semibold text-[var(--ink-primary)] mt-0.5 break-all">
                  {research.provider} / {research.model}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--surface-1)] p-3 border border-[var(--border-subtle)]">
                <p className="text-[var(--ink-muted)]">Queries executed</p>
                <p className="font-mono font-semibold text-[var(--ink-primary)] mt-0.5 tabular-nums">
                  {coverage ? coverage.queriesExecuted.length : "—"}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--surface-1)] p-3 border border-[var(--border-subtle)]">
                <p className="text-[var(--ink-muted)]">Pages retrieved</p>
                <p className="font-mono font-semibold text-[var(--ink-primary)] mt-0.5 tabular-nums">
                  {coverage ? `${coverage.pagesRetrieved} / ${coverage.pagesAttempted}` : "—"}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--surface-1)] p-3 border border-[var(--border-subtle)]">
                <p className="text-[var(--ink-muted)]">Fallback used</p>
                <p className="font-mono font-semibold text-[var(--ink-primary)] mt-0.5">
                  {coverage?.fallbackUsed ? coverage.fallbackReason ?? "Yes" : "No"}
                </p>
              </div>
            </div>

            {coverage && coverage.queriesExecuted.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-medium text-[var(--ink-muted)]">Search queries executed</p>
                <ul className="space-y-1 font-mono text-xs">
                  {coverage.queriesExecuted.map((q) => (
                    <li key={q} className="rounded-lg bg-[var(--surface-1)] px-2.5 py-1.5 border border-[var(--border-subtle)]">
                      {q}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {coverage && coverage.inaccessibleSources.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-medium text-[var(--ink-muted)]">Inaccessible or disallowed sources</p>
                <ul className="space-y-1 font-mono text-xs">
                  {coverage.inaccessibleSources.map((x) => (
                    <li key={x.url} className="rounded-lg bg-[var(--surface-1)] px-2.5 py-1.5 border border-[var(--border-subtle)] break-all">
                      {x.url} — {x.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {coverage && coverage.notCheckedAreas.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-medium text-[var(--ink-muted)]">Not checked in this run</p>
                <ul className="list-disc pl-4 space-y-1">
                  {coverage.notCheckedAreas.map((a) => <li key={a}>{a}</li>)}
                </ul>
              </div>
            )}

            <p className="text-[var(--ink-muted)] font-mono">
              Schema v{research.schemaVersion} · Generated {research.generatedAt}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
