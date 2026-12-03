"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  ShieldAlert,
  ChevronRight,
  Globe,
  MessageSquare,
  Lock,
  Search,
  Database,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "@/lib/firebase/auth-context";
import { resendVerification } from "@/lib/firebase/client";
import { useApi, type Inspection } from "@/lib/inspections-client";
import { ObservationStatus } from "@/components/ui/ObservationStatus";
import { InternyraMark } from "@/components/brand/InternyraMark";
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
      {/* Hero Welcome */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
            {firstName ? `Welcome back, ${firstName}` : "Investigation desk"}
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            Verify internship opportunities with evidence-backed analysis
          </p>
        </div>
        <Link
          href="/app/verify"
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--brand-hover)] transition-all active:scale-[0.98] self-start"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New inspection</span>
        </Link>
      </section>

      {/* Email Verification Notice */}
      {needsVerification && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--status-review-border)] bg-[var(--status-review-bg)] p-4 text-sm text-[var(--status-review-text)]"
          data-testid="verify-banner"
        >
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{verifyMsg ?? "Please verify your email address."}</span>
          </div>
          <button
            type="button"
            onClick={async () =>
              setVerifyMsg(
                (await resendVerification())
                  ? "Verification email sent."
                  : "Couldn't send right now."
              )
            }
            className="rounded-lg border border-[var(--status-review-border)] bg-[var(--surface-0)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-1)] transition-colors"
          >
            Resend
          </button>
        </div>
      )}

      {state === "error" && (
        <p role="alert" className="rounded-xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-4 text-sm text-[var(--status-risk-text)]">
          {error}
        </p>
      )}

      {/* Metric Cards */}
      {state === "loading" ? (
        <MetricTilesSkeleton />
      ) : (
        <section aria-label="Inspection summary" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "Total", value: items.length, color: "text-[var(--ink-primary)]", accent: "bg-[var(--ink-primary)]/10", testId: "tile-inspections" },
            { label: "Completed", value: completed, color: "text-[var(--status-safe-text)]", accent: "bg-[var(--status-safe-bg)]", testId: "tile-completed" },
            { label: "Attention", value: attention, color: attention > 0 ? "text-[var(--status-caution-text)]" : "text-[var(--ink-primary)]", accent: attention > 0 ? "bg-[var(--status-caution-icon)]/10" : "bg-[var(--ink-primary)]/10", testId: "tile-need-attention" },
            { label: "In progress", value: inProgress, color: "text-[var(--brand-primary)]", accent: "bg-[var(--brand-primary)]/10", testId: "tile-in-progress" },
          ].map((m) => (
            <div key={m.testId} className="glass-card p-5 space-y-2">
              <p className="text-xs font-medium text-[var(--ink-muted)] uppercase tracking-wider">{m.label}</p>
              <p className={`text-3xl font-bold tracking-tight tabular-nums ${m.color}`} data-testid={m.testId}>
                {m.value}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Inspection History */}
      <section aria-labelledby="history-title" className="space-y-4 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 id="history-title" className="text-lg font-semibold text-[var(--ink-primary)]">
            Recent inspections
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial min-w-[160px]">
              <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={localSearch ?? q}
                onChange={(e) => {
                  const val = e.target.value;
                  setLocalSearch(val);
                  if (!val && q) router.replace("/app");
                }}
                placeholder="Filter..."
                aria-label="Filter inspections"
                className="w-full sm:w-40 rounded-lg border border-[var(--border-light)] bg-[var(--surface-0)] py-1.5 pl-8 pr-3 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1" role="group" aria-label="Filter by status">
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
                        ? "bg-[var(--brand-primary)]/10 text-[var(--brand-ink)] font-semibold"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--surface-2)]"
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
            <div className="h-20 rounded-xl bg-[var(--surface-2)]" />
            <div className="h-20 rounded-xl bg-[var(--surface-2)]" />
          </div>
        ) : shown.length === 0 && state === "ready" ? (
          <EmptyState
            title={activeQuery || statusFilter !== "all" ? "No matching inspections" : "No inspections yet"}
            description={
              activeQuery || statusFilter !== "all"
                ? "Try adjusting your filters."
                : "Submit a link or recruiter message to run your first verification."
            }
            actionHref={activeQuery || statusFilter !== "all" ? undefined : "/app/verify"}
            actionLabel={activeQuery || statusFilter !== "all" ? "Reset filters" : "Start your first check"}
            onAction={
              activeQuery || statusFilter !== "all"
                ? () => { setStatusFilter("all"); setLocalSearch(""); if (q) router.replace("/app"); }
                : undefined
            }
            testId="empty-state"
          />
        ) : (
          <div className="space-y-2" role="list">
            {shown.map((i) => {
              const displayTitle = titleOf(i);
              const displaySub = subtitleOf(i);
              const sourceCount = i.research?.sources?.length ?? 0;

              return (
                <Link
                  key={i.id}
                  href={`/app/reports/${encodeURIComponent(i.id)}`}
                  className="group glass-card flex items-center gap-4 px-5 py-4 transition-all hover:shadow-md"
                  data-testid="inspection-row"
                >
                  <span className="grid place-items-center w-10 h-10 rounded-xl bg-[var(--surface-2)] text-[var(--ink-secondary)] group-hover:bg-[var(--surface-accent)] group-hover:text-[var(--brand-ink)] transition-colors shrink-0">
                    {i.inputType === "link" ? <Globe className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[var(--ink-primary)] group-hover:text-[var(--brand-ink)] transition-colors">
                      {displayTitle}
                    </p>
                    <p className="text-xs text-[var(--ink-muted)] line-clamp-1 mt-0.5">
                      {displaySub}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-[var(--ink-muted)]">
                      <span>{formatDate(i.createdAt)}</span>
                      {sourceCount > 0 && <span>· {sourceCount} sources</span>}
                      {i.fromCache && (
                        <span className="inline-flex items-center gap-0.5 text-[var(--brand-ink)]">
                          <Database className="w-3 h-3" /> cached
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <ObservationStatus researchStatus={i.research?.status} inspectionStatus={i.status} />
                    <ChevronRight className="w-4 h-4 text-[var(--ink-muted)] group-hover:text-[var(--brand-ink)] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {cursor && (
          <button
            type="button"
            disabled={more}
            onClick={async () => { setMore(true); apply(await fetchPage(cursor), true); setMore(false); }}
            className="rounded-lg border border-[var(--border-light)] bg-[var(--surface-0)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-1)] disabled:opacity-50 transition-colors"
          >
            {more ? "Loading..." : "Load more"}
          </button>
        )}
      </section>

      {/* Bottom Bar */}
      <div className="flex items-center justify-between gap-3 glass-card px-5 py-3 text-xs text-[var(--ink-muted)]">
        <div className="flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Messages are discarded after analysis. Never share banking details or OTPs.</span>
        </div>
        <Link href="/app/settings" className="text-xs font-semibold text-[var(--brand-ink)] hover:underline shrink-0">
          Privacy
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-[var(--surface-2)]" />}>
      <DashboardContent />
    </Suspense>
  );
}
