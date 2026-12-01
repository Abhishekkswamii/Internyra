"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  ShieldAlert,
  ChevronRight,
  RotateCw,
  FileText,
  Globe,
  MessageSquare,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  Lock,
  Search,
  Database,
} from "lucide-react";
import { useAuth } from "@/lib/firebase/auth-context";
import { resendVerification } from "@/lib/firebase/client";
import { useApi, type Inspection } from "@/lib/inspections-client";
import { AppPageHeader } from "@/components/ui/AppPageHeader";
import { DashboardMetricCard } from "@/components/ui/DashboardMetricCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { MetricTilesSkeleton } from "@/components/ui/LoadingSkeleton";

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function titleOf(i: Inspection): string {
  const s = i.submission;
  const company = i.research?.company.name ?? s.claimedCompany;
  const role = i.research?.opportunityProfile?.programName ?? i.research?.role ?? s.claimedRole;
  if (company && role) return `${company} — ${role}`;
  if (company) return company;
  if (i.inputType === "link" && (s.normalizedUrl || s.url)) {
    const raw = s.normalizedUrl ?? s.url!;
    try {
      return new URL(raw).hostname;
    } catch {
      return raw;
    }
  }
  return `Recruiter message (${s.textLength ?? 0} characters)`;
}

function subtitleOf(i: Inspection): string {
  if (i.status === "failed") return i.error?.message ?? "Could not complete the inspection";
  if (i.status === "queued" || i.status === "running") return "Research in progress";
  if (i.research?.summary) return i.research.summary;
  if (i.submission.claimedRole) return i.submission.claimedRole;
  if (i.submission.url) return i.submission.url;
  return "Report ready";
}

type StatusFilter = "all" | "completed" | "attention" | "in_progress" | "failed";

function isAttention(i: Inspection) {
  return (
    i.research?.status === "suspicious_indicators_found" ||
    i.research?.status === "needs_caution"
  );
}

function DashboardContent() {
  const { user } = useAuth();
  const api = useApi();
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = (searchParams.get("search") ?? searchParams.get("q") ?? "").trim().toLowerCase();

  const needsVerification = Boolean(
    user && !user.emailVerified && user.providerData.some((p) => p.providerId === "password")
  );

  const [items, setItems] = useState<Inspection[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [localSearch, setLocalSearch] = useState<string | null>(null);

  const fetchPage = useCallback(
    (c?: string | null) => {
      const qs = new URLSearchParams({ limit: "20" });
      if (c) qs.set("cursor", c);
      return api<{ inspections: Inspection[]; nextCursor: string | null }>(`/api/inspections?${qs}`);
    },
    [api]
  );

  const apply = useCallback((r: Awaited<ReturnType<typeof fetchPage>>, append: boolean) => {
    if (!r.ok) {
      setError(r.message);
      setState("error");
      return;
    }
    setItems((prev) => (append ? [...prev, ...r.data.inspections] : r.data.inspections));
    setCursor(r.data.nextCursor);
    setState("ready");
  }, []);

  useEffect(() => {
    let cancel = false;
    void fetchPage().then((r) => {
      if (!cancel) apply(r, false);
    });
    return () => {
      cancel = true;
    };
  }, [fetchPage, apply]);

  const activeQuery = (localSearch ?? q).trim().toLowerCase();

  const shown = useMemo(() => {
    return items.filter((i) => {
      if (statusFilter === "completed" && i.status !== "completed") return false;
      if (statusFilter === "attention" && !isAttention(i)) return false;
      if (statusFilter === "in_progress" && i.status !== "queued" && i.status !== "running") return false;
      if (statusFilter === "failed" && i.status !== "failed") return false;
      if (activeQuery) {
        const hay = `${titleOf(i)} ${subtitleOf(i)} ${i.submission.url ?? ""} ${i.submission.claimedCompany ?? ""}`.toLowerCase();
        if (!hay.includes(activeQuery)) return false;
      }
      return true;
    });
  }, [items, statusFilter, activeQuery]);

  const count = (f: (i: Inspection) => boolean) => items.filter(f).length;
  const attention = count(isAttention);
  const completed = count((i) => i.status === "completed");
  const inProgress = count((i) => i.status === "queued" || i.status === "running");

  const firstName = user?.displayName?.split(" ")[0];

  const filterChips: Array<{ id: StatusFilter; label: string }> = [
    { id: "all", label: "All" },
    { id: "completed", label: "Completed" },
    { id: "attention", label: "Needs attention" },
    { id: "in_progress", label: "In progress" },
    { id: "failed", label: "Failed" },
  ];

  return (
    <div className="space-y-8 animate-fade-in pb-8">
      {/* Workspace Header */}
      <AppPageHeader
        title="Your workspace"
        eyebrow={firstName ? `Welcome back, ${firstName}` : "Student workspace"}
        description="Review your internship checks, verify links or recruiter outreach, and read the public evidence behind every report."
        actions={
          <Link
            href="/app/verify"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4.5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-[var(--brand-secondary)] transition-all active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New inspection</span>
          </Link>
        }
      />

      {/* Email Verification Notice */}
      {needsVerification && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--status-review-border)] bg-[var(--status-review-bg)] p-4 text-xs sm:text-sm text-[var(--status-review-text)]"
          data-testid="verify-banner"
        >
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[var(--status-review-icon)] shrink-0" />
            <span>
              {verifyMsg ??
                "Please verify your email address. We sent a link to your inbox when you signed up."}
            </span>
          </div>
          <button
            type="button"
            onClick={async () =>
              setVerifyMsg(
                (await resendVerification())
                  ? "Verification email sent. Check your inbox."
                  : "Couldn't send the email right now. Try again later."
              )
            }
            className="rounded-xl border border-[var(--status-review-border)] bg-[var(--surface-0)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-1)] transition-colors"
          >
            Resend email
          </button>
        </div>
      )}

      {state === "error" && (
        <p
          role="alert"
          className="rounded-2xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-4 text-sm text-[var(--status-risk-text)]"
        >
          {error}
        </p>
      )}

      {/* Workspace Metrics + Quiet Editorial Intro */}
      {state === "loading" ? (
        <MetricTilesSkeleton />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr] items-stretch">
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
            <DashboardMetricCard
              label="Total inspections"
              value={items.length}
              sublabel={cursor ? "Loaded page" : "Saved reports"}
              icon={ShieldCheck}
              variant="neutral"
              testId="tile-inspections"
            />
            <DashboardMetricCard
              label="Completed"
              value={completed}
              sublabel="Reports ready"
              icon={CheckCircle2}
              variant="safe"
              testId="tile-completed"
            />
            <DashboardMetricCard
              label="Needs attention"
              value={attention}
              sublabel="Caution or flags"
              icon={AlertTriangle}
              variant={attention > 0 ? "caution" : "neutral"}
              testId="tile-need-attention"
            />
            <DashboardMetricCard
              label="In progress"
              value={inProgress}
              sublabel="Active checks"
              icon={RotateCw}
              variant={inProgress > 0 ? "brand" : "neutral"}
              testId="tile-in-progress"
            />
          </div>

          <div className="rounded-2xl border border-[var(--border-light)] bg-[var(--surface-0)] overflow-hidden flex flex-col sm:flex-row items-stretch">
            <div className="p-5 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Before you reply or pay</span>
                </span>
                <h2 className="text-base font-semibold tracking-tight text-[var(--ink-primary)]">
                  Check an internship link or recruiter message
                </h2>
                <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                  Internyra checks official company domains, listing consistency, and warning signs across public web sources—separating confirmed facts from unverified claims.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link
                  href="/app/verify"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
                >
                  <span>Start an inspection</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
            <div className="hidden sm:block w-36 lg:w-40 shrink-0 border-l border-[var(--border-subtle)] bg-[var(--surface-1)] relative overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/core/workspace-editorial.webp"
                alt="Minimal desk magnifying lens and structured research folio"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      )}

      {/* Inspection History */}
      <section aria-labelledby="history-title" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2.5">
            <h2 id="history-title" className="text-base font-semibold text-[var(--ink-primary)]">
              Inspection history
            </h2>
            <span className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
              {shown.length} {shown.length === 1 ? "report" : "reports"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={localSearch ?? q}
                onChange={(e) => {
                  const val = e.target.value;
                  setLocalSearch(val);
                  if (!val && q) router.replace("/app");
                }}
                placeholder="Filter reports..."
                aria-label="Filter inspections"
                className="w-full sm:w-48 rounded-xl border border-[var(--border-light)] bg-[var(--surface-0)] py-1.5 pl-8 pr-2.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by status">
              {filterChips.map((chip) => {
                const active = statusFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(chip.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[var(--surface-accent)] text-[var(--brand-secondary)] font-semibold"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {state === "loading" ? (
          <div className="space-y-3 animate-pulse" aria-busy="true">
            <div className="h-20 rounded-2xl bg-[var(--surface-2)]" />
            <div className="h-20 rounded-2xl bg-[var(--surface-2)]" />
          </div>
        ) : shown.length === 0 && state === "ready" ? (
          <EmptyState
            imageSrc={activeQuery || statusFilter !== "all" ? undefined : "/images/core/empty-state-lens.webp"}
            imageAlt={activeQuery || statusFilter !== "all" ? undefined : "Optical glass inspection lens"}
            title={
              activeQuery || statusFilter !== "all"
                ? "No matching inspections"
                : "No inspections yet"
            }
            description={
              activeQuery || statusFilter !== "all"
                ? "Try clearing your filter or searching for another company or URL."
                : "Submit an internship link or recruiter message to run an evidence-backed verification check. Your private reports will appear here."
            }
            actionHref={activeQuery || statusFilter !== "all" ? undefined : "/app/verify"}
            actionLabel={activeQuery || statusFilter !== "all" ? "Reset filters" : "Start your first check"}
            onAction={
              activeQuery || statusFilter !== "all"
                ? () => {
                    setStatusFilter("all");
                    setLocalSearch("");
                    if (q) router.replace("/app");
                  }
                : undefined
            }
            testId="empty-state"
          />
        ) : (
          <div className="rounded-2xl border border-[var(--border-light)] bg-[var(--surface-0)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            {shown.map((i) => {
              const displayTitle = titleOf(i);
              const displaySub = subtitleOf(i);
              const sourceCount = i.research?.sources?.length ?? 0;

              return (
                <Link
                  key={i.id}
                  href={`/app/reports/${encodeURIComponent(i.id)}`}
                  className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-4 transition-colors hover:bg-[var(--surface-1)]"
                  data-testid="inspection-row"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="grid place-items-center w-8 h-8 rounded-xl bg-[var(--surface-2)] text-[var(--ink-secondary)] group-hover:bg-[var(--surface-accent)] group-hover:text-[var(--brand-primary)] transition-colors shrink-0">
                        {i.inputType === "link" ? (
                          <Globe className="w-4 h-4" />
                        ) : (
                          <MessageSquare className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm sm:text-base font-semibold text-[var(--ink-primary)] group-hover:text-[var(--brand-primary)] transition-colors">
                          {displayTitle}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-[var(--ink-secondary)] line-clamp-1 pl-10.5">
                      {displaySub}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-10.5 text-xs text-[var(--ink-muted)]">
                      <span>{i.inputType === "link" ? "URL inspection" : "Message inspection"}</span>
                      <span>·</span>
                      <span>{formatDate(i.createdAt)}</span>
                      {sourceCount > 0 && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <FileText className="w-3 h-3" aria-hidden="true" />
                            {sourceCount} {sourceCount === 1 ? "source" : "sources"}
                          </span>
                        </>
                      )}
                      {i.fromCache && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-[var(--brand-primary)] font-medium">
                            <Database className="w-3 h-3" aria-hidden="true" />
                            Reused verified cache
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-10.5 sm:pl-0 shrink-0">
                    <StatusBadge
                      researchStatus={i.research?.status}
                      inspectionStatus={i.status}
                    />
                    <ChevronRight className="w-4 h-4 text-[var(--ink-muted)] group-hover:text-[var(--brand-primary)] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {cursor && (
          <div className="pt-2">
            <button
              type="button"
              disabled={more}
              onClick={async () => {
                setMore(true);
                apply(await fetchPage(cursor), true);
                setMore(false);
              }}
              className="rounded-xl border border-[var(--border-light)] bg-[var(--surface-0)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-1)] disabled:opacity-50 transition-colors"
            >
              {more ? "Loading more reports…" : "Load more inspections"}
            </button>
          </div>
        )}
      </section>

      {/* Privacy & Safety Footnote */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-0)] px-5 py-4 text-xs text-[var(--ink-secondary)]">
        <div className="flex items-start sm:items-center gap-2.5">
          <Lock className="w-4 h-4 text-[var(--status-verified-icon)] shrink-0 mt-0.5 sm:mt-0" />
          <p className="leading-relaxed">
            Raw recruiter messages are discarded immediately once processed. Never share banking details, OTPs, or upfront fees.
          </p>
        </div>
        <Link
          href="/app/settings"
          className="text-xs font-semibold text-[var(--brand-primary)] hover:underline shrink-0"
        >
          Privacy &amp; settings
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-[var(--surface-2)]" />}>
      <DashboardContent />
    </Suspense>
  );
}
