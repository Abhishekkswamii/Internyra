"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Cpu,
  Search,
  ExternalLink,
  Sparkles,
  Activity,
  Database,
} from "lucide-react";
import { useAuth } from "@/lib/firebase/auth-context";
import { useApi, type Inspection } from "@/lib/inspections-client";
import { formatDateTime } from "@/components/report/meta";
import { AppPageHeader } from "@/components/ui/AppPageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AdminHealthIndicator } from "@/components/ui/AdminHealthIndicator";
import { MobileDataCard } from "@/components/ui/MobileDataCard";
import { MetricTilesSkeleton } from "@/components/ui/LoadingSkeleton";

type View = "overview" | "users" | "inspections" | "ai" | "health" | "usage";
type InspStatusFilter = "all" | "completed" | "failed" | "active";
type InspTypeFilter = "all" | "link" | "message";

interface Overview {
  counts: {
    users: number | null;
    inspections: number | null;
    byStatus: Record<string, number | null>;
    partial?: boolean;
    unavailable?: string[];
  };
  usage: {
    cache: Record<string, number | null>;
    providers: Record<string, number | null>;
    fallbacks: number | null;
    rateLimited: number | null;
    partial?: boolean;
    unavailable?: string[];
  };
  partial?: boolean;
  unavailable?: string[];
  requestId?: string;
  redisConfigured: boolean;
  redisReachable: boolean;
  ai: {
    enabled: boolean;
    geminiConfigured: boolean;
    openaiConfigured: boolean;
    webSearchEnabled: boolean;
    strategy: string;
  };
}

interface UserRow {
  uid: string;
  email?: string;
  provider?: string;
  createdAt: string;
  lastSeenAt?: string;
}

interface UsageRow {
  id: string;
  type: string;
  provider?: string;
  model?: string;
  cacheEvent?: string;
  fallback?: boolean;
  webSearchUsed?: boolean;
  success?: boolean;
  code?: string;
  timestamp: string;
}

interface SmokeResult {
  ok: boolean;
  checkedAt: string;
  envPresence: Record<string, boolean>;
  gemini: {
    configured: boolean;
    ok: boolean;
    model: string;
    validJson: boolean;
    errorKind?: string;
    httpStatus?: number;
    durationMs: number;
  };
  openai: {
    configured: boolean;
    ok: boolean;
    model: string;
    validJson: boolean;
    errorKind?: string;
    httpStatus?: number;
    durationMs: number;
  };
  redis: {
    configured: boolean;
    ok: boolean;
    ping: boolean;
    setGetTtl: boolean;
    lockAcquire: boolean;
    lockConflict: boolean;
    lockRelease: boolean;
    cleanup: boolean;
  };
}

interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

function Table({
  head,
  rows,
  empty,
}: {
  head: string[];
  rows: (string | number | React.ReactNode)[][];
  empty: string;
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border-light)] bg-[var(--surface-0)] p-8 text-center text-xs sm:text-sm text-[var(--ink-secondary)]">
        {empty}
      </div>
    );
  }
  return (
    <div className="overflow-x-auto glass-card">
      <table className="w-full min-w-[580px] text-left text-[13px] border-collapse">
        <thead className="border-b border-[var(--border-light)] bg-[var(--surface-1)]">
          <tr>
            {head.map((h) => (
              <th
                key={h}
                className="px-4 py-3 font-semibold text-xs text-[var(--ink-secondary)]"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)]">
          {rows.map((r, i) => (
            <tr key={i} className="hover:bg-[var(--surface-1)]/70 transition-colors">
              {r.map((c, j) => (
                <td key={j} className="px-4 py-3.5 text-[var(--ink-primary)] align-middle text-[13px]">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminPage() {
  const { isAdmin, loading } = useAuth();
  const api = useApi();
  const [view, setView] = useState<View>("overview");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<Page<UserRow>>({ items: [], nextCursor: null });
  const [insp, setInsp] = useState<Page<Inspection>>({ items: [], nextCursor: null });
  const [usage, setUsage] = useState<Page<UsageRow>>({ items: [], nextCursor: null });
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [error, setError] = useState("");
  const [searchFilter, setSearchFilter] = useState("");
  const [inspStatusFilter, setInspStatusFilter] = useState<InspStatusFilter>("all");
  const [inspTypeFilter, setInspTypeFilter] = useState<InspTypeFilter>("all");
  const [smoke, setSmoke] = useState<SmokeResult | null>(null);
  const [smokeBusy, setSmokeBusy] = useState(false);
  const [smokeError, setSmokeError] = useState("");

  const runLiveDiagnostics = useCallback(async () => {
    setSmokeBusy(true);
    setSmokeError("");
    const r = await api<SmokeResult>("/api/admin/smoke", { method: "POST", forceToken: true });
    setSmokeBusy(false);
    if (!r.ok) {
      setSmokeError(r.message);
      return;
    }
    setSmoke(r.data);
  }, [api]);

  const fetchView = useCallback(
    (v: View, cursor?: string | null) => {
      const backendParam = v === "ai" || v === "health" ? "overview" : v;
      return api<unknown>(
        `/api/admin/data?view=${backendParam}&limit=20${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
        { forceToken: true }
      );
    },
    [api]
  );

  const apply = useCallback((v: View, r: Awaited<ReturnType<typeof fetchView>>, append: boolean) => {
    if (!r.ok) {
      setError(r.message);
      setState("error");
      return;
    }
    const merge = <T,>(prev: Page<T>, next: Page<T>): Page<T> => ({
      items: append ? [...prev.items, ...next.items] : next.items,
      nextCursor: next.nextCursor,
    });
    if (v === "overview" || v === "ai" || v === "health") {
      setOverview(r.data as Overview);
    } else if (v === "users") {
      setUsers((p) => merge(p, r.data as Page<UserRow>));
    } else if (v === "inspections") {
      setInsp((p) => merge(p, r.data as Page<Inspection>));
    } else if (v === "usage") {
      setUsage((p) => merge(p, r.data as Page<UsageRow>));
    }
    setState("ready");
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    let alive = true;
    void fetchView(view).then((r) => alive && apply(view, r, false));
    return () => {
      alive = false;
    };
  }, [isAdmin, view, fetchView, apply]);

  const filteredUsers = useMemo(() => {
    if (!searchFilter) return users.items;
    const q = searchFilter.toLowerCase();
    return users.items.filter((u) => `${u.email ?? ""} ${u.uid}`.toLowerCase().includes(q));
  }, [users.items, searchFilter]);

  const filteredInspections = useMemo(() => {
    return insp.items.filter((i) => {
      if (inspStatusFilter === "completed" && i.status !== "completed") return false;
      if (inspStatusFilter === "failed" && i.status !== "failed") return false;
      if (inspStatusFilter === "active" && i.status !== "queued" && i.status !== "running") return false;
      if (inspTypeFilter !== "all" && i.inputType !== inspTypeFilter) return false;
      if (searchFilter) {
        const q = searchFilter.toLowerCase();
        const hay = `${i.id} ${i.ownerUid} ${i.submission.url ?? ""} ${i.submission.claimedCompany ?? ""} ${i.research?.company.name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [insp.items, inspStatusFilter, inspTypeFilter, searchFilter]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-[var(--surface-2)] rounded-2xl" />
        <MetricTilesSkeleton />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-20 text-center animate-fade-in">
        <div className="mx-auto grid place-items-center w-12 h-12 rounded-2xl bg-[var(--status-risk-bg)] border border-[var(--status-risk-border)] text-[var(--status-risk-text)]">
          <ShieldAlert className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-[var(--ink-primary)]">Administrator access required</h1>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
            This area requires verified custom-claim administrator privileges.
          </p>
        </div>
        <Link
          href="/app"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-hover)] transition-colors"
        >
          <span>Return to workspace</span>
        </Link>
      </div>
    );
  }

  const tabs: [View, string][] = [
    ["overview", "Overview"],
    ["users", "Students"],
    ["inspections", "Inspections"],
    ["ai", "AI & Providers"],
    ["health", "System Health"],
    ["usage", "Usage events"],
  ];

  const moreButton = (page: Page<unknown>) =>
    page.nextCursor && (
      <button
        type="button"
        onClick={async () => {
          setState("loading");
          apply(view, await fetchView(view, page.nextCursor), true);
        }}
        disabled={state === "loading"}
        className="mt-4 rounded-xl border border-[var(--border-light)] bg-[var(--surface-0)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-1)] disabled:opacity-50 transition-colors"
      >
        Load more records
      </button>
    );

  const totalCompleted = overview?.counts.byStatus.completed ?? null;
  const totalFailed = overview?.counts.byStatus.failed ?? null;
  const fmtMetric = (v: number | null | undefined): string | number =>
    typeof v === "number" ? v : "Unavailable";

  return (
    <div className="space-y-7 animate-fade-in pb-12">
      {/* Console Header */}
      <AppPageHeader
        title="Operations console"
        eyebrow="Administration"
      />

      {/* Primary Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Admin views"
        className="flex gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] pb-2 scrollbar-none"
      >
        {tabs.map(([v, name]) => {
          const isActive = view === v;
          return (
            <button
              key={v}
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setState("loading");
                setView(v);
                setSearchFilter("");
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                isActive
                  ? "bg-[var(--ink-primary)]/[0.08] dark:bg-white/[0.11] text-[var(--ink-primary)] font-semibold"
                  : "text-[var(--ink-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>

      {state === "error" && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-4 text-xs sm:text-sm text-[var(--status-risk-text)]"
        >
          {error}
        </div>
      )}

      {/* VIEW 1: OVERVIEW */}
      {view === "overview" && overview && (
        <div className="space-y-7" data-testid="admin-overview">
          {overview.partial && (
            <div
              role="status"
              className="rounded-2xl border border-[var(--status-review-border)] bg-[var(--status-review-bg)] p-4 text-xs sm:text-sm text-[var(--status-review-text)] space-y-1"
            >
              <p className="font-semibold">Some overview counters are currently unavailable.</p>
              <p className="font-mono text-xs">
                Unavailable metrics: {(overview.unavailable ?? []).join(", ") || "partial query failure"}
                {overview.requestId ? ` · Request: ${overview.requestId}` : ""}
              </p>
            </div>
          )}

          {/* Primary Operational Summary Group */}
          <section
            aria-label="Operational telemetry counts"
            className="glass-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]"
          >
            <div className="px-5 py-4 space-y-1">
              <p className="text-xs font-medium text-[var(--ink-muted)]">Registered students</p>
              <p className="text-2xl font-semibold tracking-tight tabular-nums text-[var(--ink-primary)]">
                {fmtMetric(overview.counts.users)}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">Firebase user profiles</p>
            </div>
            <div className="px-5 py-4 space-y-1">
              <p className="text-xs font-medium text-[var(--ink-muted)]">Total inspections</p>
              <p className="text-2xl font-semibold tracking-tight tabular-nums text-[var(--brand-ink)]">
                {fmtMetric(overview.counts.inspections)}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">Stored records</p>
            </div>
            <div className="px-5 py-4 space-y-1">
              <p className="text-xs font-medium text-[var(--ink-muted)]">Completed reports</p>
              <p className="text-2xl font-semibold tracking-tight tabular-nums text-[var(--status-safe-text)]">
                {fmtMetric(totalCompleted)}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">Published findings</p>
            </div>
            <div className="px-5 py-4 space-y-1">
              <p className="text-xs font-medium text-[var(--ink-muted)]">Failed inspections</p>
              <p className={`text-2xl font-semibold tracking-tight tabular-nums ${typeof totalFailed === "number" && totalFailed > 0 ? "text-[var(--status-risk-text)]" : "text-[var(--ink-primary)]"}`}>
                {fmtMetric(totalFailed)}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">Error or unvalidated</p>
            </div>
          </section>

          {/* Runtime & Service Matrix */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Runtime services</h2>
              <button
                type="button"
                onClick={() => {
                  setState("loading");
                  setView("health");
                }}
                className="text-xs font-semibold text-[var(--brand-ink)] hover:underline"
              >
                Open live diagnostics →
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <AdminHealthIndicator
                name="Cloud Firestore"
                status={overview.counts.partial ? "degraded" : "healthy"}
                statusLabel={overview.counts.partial ? "Partial read" : "Reachable"}
                detail="asia-southeast1 · Document database"
                lastChecked="Live query"
              />
              <AdminHealthIndicator
                name="Upstash Redis Cache"
                status={overview.redisConfigured ? (overview.redisReachable ? "healthy" : "down") : "disabled"}
                statusLabel={
                  overview.redisConfigured
                    ? overview.redisReachable
                      ? "Connected"
                      : "Unreachable"
                    : "Not configured"
                }
                detail={overview.redisConfigured ? "Research dedup & distributed locks" : "Running cacheless"}
              />
              <AdminHealthIndicator
                name="AI Inspection Switch"
                status={overview.ai.enabled ? "configured" : "disabled"}
                statusLabel={overview.ai.enabled ? "Enabled" : "Paused"}
                detail={
                  overview.ai.enabled
                    ? `${overview.ai.strategy.replace(/_/g, " ")} · run Health check to test live`
                    : "Kill switch engaged"
                }
              />
            </div>
          </section>

          {/* Breakdown Tables */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                Recorded telemetry events
              </h3>
              <Table
                head={["Metric", "Recorded count"]}
                empty="No events recorded"
                rows={[
                  ["Gemini analyses", fmtMetric(overview.usage.providers.gemini)],
                  ["OpenAI analyses", fmtMetric(overview.usage.providers.openai)],
                  ["Fallback executions", fmtMetric(overview.usage.fallbacks)],
                  ["Rate-limit hits", fmtMetric(overview.usage.rateLimited)],
                  ["Cache hits", fmtMetric(overview.usage.cache.hit)],
                  ["Cache misses", fmtMetric(overview.usage.cache.miss)],
                  ["Cache refreshes", fmtMetric(overview.usage.cache.refresh)],
                  ["Cache errors", fmtMetric(overview.usage.cache.error)],
                ]}
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                Inspection lifecycle &amp; provider config
              </h3>
              <Table
                head={["Attribute", "Current value"]}
                empty="No configuration data"
                rows={[
                  ["Queued inspections", fmtMetric(overview.counts.byStatus.queued)],
                  ["Active (running)", fmtMetric(overview.counts.byStatus.running)],
                  ["AI engine switch", overview.ai.enabled ? "Enabled" : "Paused"],
                  ["Gemini (Primary)", overview.ai.geminiConfigured ? "Configured (secret installed)" : "Not configured"],
                  ["OpenAI (Fallback)", overview.ai.openaiConfigured ? "Configured (secret installed)" : "Not configured"],
                  ["Web search grounding", overview.ai.webSearchEnabled ? "Enabled" : "Disabled"],
                ]}
              />
            </div>
          </div>

          <p className="text-xs text-[var(--ink-muted)]">
            Counts come only from events recorded by the app. Configured means credentials are present; run Live Diagnostics under System Health to verify live provider responses.
          </p>
        </div>
      )}

      {/* VIEW 2: STUDENTS */}
      {view === "users" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative max-w-sm w-full">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Filter students by email or UID…"
                aria-label="Filter students"
                className="w-full bg-[var(--surface-0)] border border-[var(--border-light)] rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>
            <span className="text-xs text-[var(--ink-muted)] tabular-nums">
              {filteredUsers.length} student account(s)
            </span>
          </div>

          <div className="hidden md:block">
            <Table
              head={["Student email", "Provider", "Created", "Last activity"]}
              empty="No student accounts registered yet."
              rows={filteredUsers.map((u) => [
                <div key="em" className="min-w-0">
                  <p className="font-medium text-[var(--ink-primary)] truncate">{u.email ?? "(anonymous identity)"}</p>
                  <p className="font-mono text-[11px] text-[var(--ink-muted)] truncate">{u.uid}</p>
                </div>,
                <span key="prov" className="bg-[var(--surface-2)] px-2 py-0.5 rounded text-xs font-mono">
                  {u.provider ?? "firebase"}
                </span>,
                formatDateTime(u.createdAt),
                u.lastSeenAt ? formatDateTime(u.lastSeenAt) : "—",
              ])}
            />
          </div>

          <div className="md:hidden space-y-3">
            {filteredUsers.length === 0 ? (
              <p className="p-8 text-center text-xs text-[var(--ink-muted)] border border-dashed border-[var(--border-light)] rounded-2xl">
                No students found.
              </p>
            ) : (
              filteredUsers.map((u) => (
                <MobileDataCard
                  key={u.uid}
                  title={u.email ?? "(anonymous identity)"}
                  subtitle={`UID: ${u.uid.slice(0, 18)}…`}
                  tag={<span className="text-xs font-mono px-2 py-0.5 bg-[var(--surface-2)] rounded">{u.provider ?? "email"}</span>}
                  metadata={[
                    { label: "Registered", value: formatDateTime(u.createdAt) },
                    { label: "Last activity", value: u.lastSeenAt ? formatDateTime(u.lastSeenAt) : "—" },
                  ]}
                />
              ))
            )}
          </div>

          {moreButton(users)}
        </div>
      )}

      {/* VIEW 3: INSPECTIONS */}
      {view === "inspections" && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative max-w-sm w-full">
                <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Filter by target, company, owner, or ID…"
                  aria-label="Filter inspections"
                  className="w-full bg-[var(--surface-0)] border border-[var(--border-light)] rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--brand-primary)]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Status filter">
                {(
                  [
                    ["all", "All"],
                    ["completed", "Completed"],
                    ["failed", "Failed"],
                    ["active", "Active"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={inspStatusFilter === id}
                    onClick={() => setInspStatusFilter(id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      inspStatusFilter === id
                        ? "bg-[var(--surface-accent)] text-[var(--brand-ink)] font-semibold"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--surface-2)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 border-l border-[var(--border-subtle)] pl-2" role="group" aria-label="Input type filter">
                {(
                  [
                    ["all", "All types"],
                    ["link", "URL"],
                    ["message", "Message"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={inspTypeFilter === id}
                    onClick={() => setInspTypeFilter(id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      inspTypeFilter === id
                        ? "bg-[var(--surface-2)] text-[var(--ink-primary)] font-semibold"
                        : "text-[var(--ink-muted)] hover:bg-[var(--surface-2)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <span className="text-xs text-[var(--ink-muted)] tabular-nums">
              {filteredInspections.length} inspection(s)
            </span>
          </div>

          <div className="hidden md:block">
            <Table
              head={["Timestamp", "Type", "Target / company", "Status", "Finding", "Execution", "Actions"]}
              empty="No inspections match the current filter."
              rows={filteredInspections.map((i) => [
                formatDateTime(i.createdAt),
                <span key="type" className="bg-[var(--surface-2)] px-2 py-0.5 rounded text-xs font-mono">
                  {i.inputType}
                </span>,
                <div key="targ" className="min-w-0 max-w-[260px]">
                  <p
                    className="truncate font-semibold text-[var(--ink-primary)]"
                    title={i.research?.company.name ?? i.submission.claimedCompany ?? i.submission.url ?? i.id}
                  >
                    {i.research?.company.name ??
                      i.submission.claimedCompany ??
                      i.submission.url ??
                      `Message (${i.submission.textLength ?? 0} chars)`}
                  </p>
                  <p className="truncate text-[11px] font-mono text-[var(--ink-muted)]" title={i.submission.url ?? i.ownerUid}>
                    {i.submission.url ?? `Owner ${i.ownerUid.slice(0, 12)}…`}
                  </p>
                </div>,
                <StatusBadge key="st" inspectionStatus={i.status} size="sm" />,
                i.research?.status ? (
                  <StatusBadge key="rs" researchStatus={i.research.status} size="sm" />
                ) : (
                  <span key="rs-empty" className="text-[var(--ink-muted)]">—</span>
                ),
                <div key="prov" className="text-xs text-[var(--ink-secondary)]">
                  <span className="font-mono">
                    {i.provider ? `${i.provider}${i.fallbackOccurred ? " (fb)" : ""}` : "local"}
                  </span>
                  {i.fromCache && (
                    <span className="ml-1.5 inline-flex items-center gap-0.5 text-[var(--brand-ink)] font-medium">
                      <Database className="w-3 h-3" aria-hidden="true" />
                      cache
                    </span>
                  )}
                  {i.research?.sources && (
                    <span className="block text-[11px] text-[var(--ink-muted)] tabular-nums">
                      {i.research.sources.length} source(s)
                    </span>
                  )}
                </div>,
                <Link
                  key="act"
                  href={`/app/admin/reports/${encodeURIComponent(i.id)}`}
                  className="inline-flex items-center gap-1 text-[var(--brand-ink)] hover:underline font-semibold text-xs whitespace-nowrap"
                >
                  <span>Inspect report</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>,
              ])}
            />
          </div>

          <div className="md:hidden space-y-3">
            {filteredInspections.length === 0 ? (
              <p className="p-8 text-center text-xs text-[var(--ink-muted)] border border-dashed border-[var(--border-light)] rounded-2xl">
                No inspections found.
              </p>
            ) : (
              filteredInspections.map((i) => (
                <MobileDataCard
                  key={i.id}
                  title={
                    i.research?.company.name ??
                    i.submission.claimedCompany ??
                    i.submission.url ??
                    `Message (${i.submission.textLength ?? 0} chars)`
                  }
                  subtitle={i.submission.url ?? i.id}
                  href={`/app/admin/reports/${encodeURIComponent(i.id)}`}
                  tag={<StatusBadge inspectionStatus={i.status} size="sm" />}
                  metadata={[
                    { label: "Date", value: formatDateTime(i.createdAt) },
                    {
                      label: "Finding",
                      value: i.research?.status
                        ? i.research.status.replace(/_/g, " ")
                        : i.error?.code ?? "Pending",
                    },
                  ]}
                />
              ))
            )}
          </div>

          {moreButton(insp)}
        </div>
      )}

      {/* VIEW 4: AI & PROVIDERS */}
      {view === "ai" && overview && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="glass-card p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--brand-ink)]" />
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Google Gemini (Primary)</h3>
                </div>
                <span
                  className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                    overview.ai.geminiConfigured
                      ? "bg-[var(--status-verified-bg)] text-[var(--status-verified-text)] border-[var(--status-verified-border)]"
                      : "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)] border-[var(--status-neutral-border)]"
                  }`}
                >
                  {overview.ai.geminiConfigured ? "Configured" : "Not configured"}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
                Configured for primary company, domain, and public-web investigation with Google Search grounding and structured verification outputs.
              </p>
              <div className="pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--ink-muted)] tabular-nums">
                Recorded requests: {fmtMetric(overview.usage.providers.gemini)}
              </div>
            </div>

            <div className="glass-card p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[var(--brand-ink)]" />
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">OpenAI (Fallback)</h3>
                </div>
                <span
                  className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                    overview.ai.openaiConfigured
                      ? "bg-[var(--status-verified-bg)] text-[var(--status-verified-text)] border-[var(--status-verified-border)]"
                      : "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-text)] border-[var(--status-neutral-border)]"
                  }`}
                >
                  {overview.ai.openaiConfigured ? "Configured" : "Not configured"}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
                Engaged automatically when the primary provider encounters quota exhaustion, rate limits, or transient upstream failures.
              </p>
              <div className="pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--ink-muted)] tabular-nums">
                Recorded requests: {fmtMetric(overview.usage.providers.openai)} · Fallbacks: {fmtMetric(overview.usage.fallbacks)}
              </div>
            </div>
          </div>

          <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-secondary)]">
            <div className="space-y-0.5">
              <p className="font-semibold text-[var(--ink-primary)]">Strategy &amp; grounding policy</p>
              <p>
                Active strategy: <span className="font-mono text-[var(--ink-primary)]">{overview.ai.strategy.replace(/_/g, " ")}</span> · Web search grounding: <span className="font-semibold text-[var(--ink-primary)]">{overview.ai.webSearchEnabled ? "Enabled" : "Disabled"}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setState("loading");
                setView("health");
              }}
              className="rounded-xl border border-[var(--border-light)] bg-[var(--surface-1)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-2)] transition-colors"
            >
              Verify live access
            </button>
          </div>
        </div>
      )}

      {/* VIEW 5: SYSTEM HEALTH */}
      {view === "health" && overview && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 glass-card p-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Live runtime provider &amp; cache diagnostics
                </p>
              </div>
              <p className="text-xs text-[var(--ink-secondary)]">
                Executes live end-to-end checks for Secret Manager credentials, Gemini/OpenAI authentication, and Upstash Redis locks &amp; TTL inside Cloud Run.
              </p>
            </div>
            <button
              type="button"
              onClick={runLiveDiagnostics}
              disabled={smokeBusy}
              className="rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-50 transition-colors"
            >
              {smokeBusy ? "Running diagnostics…" : "Run live diagnostics"}
            </button>
          </div>

          {smokeError && (
            <div role="alert" className="rounded-2xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-4 text-xs text-[var(--status-risk-text)]">
              {smokeError}
            </div>
          )}

          {smoke && (
            <div className="grid sm:grid-cols-3 gap-3" data-testid="admin-smoke-results">
              <AdminHealthIndicator
                name={`Gemini (${smoke.gemini.model})`}
                status={smoke.gemini.ok ? "healthy" : smoke.gemini.configured ? "down" : "disabled"}
                statusLabel={smoke.gemini.ok ? `Pass · ${smoke.gemini.durationMs}ms` : smoke.gemini.errorKind ?? "Failed"}
                detail={smoke.gemini.validJson ? "Authenticated · valid JSON" : "Auth or response check failed"}
                lastChecked={formatDateTime(smoke.checkedAt)}
              />
              <AdminHealthIndicator
                name={`OpenAI (${smoke.openai.model})`}
                status={smoke.openai.ok ? "healthy" : smoke.openai.configured ? "down" : "disabled"}
                statusLabel={smoke.openai.ok ? `Pass · ${smoke.openai.durationMs}ms` : smoke.openai.errorKind ?? "Failed"}
                detail={smoke.openai.validJson ? "Authenticated · valid JSON" : "Auth or response check failed"}
                lastChecked={formatDateTime(smoke.checkedAt)}
              />
              <AdminHealthIndicator
                name="Upstash Redis Locks & TTL"
                status={smoke.redis.ok ? "healthy" : smoke.redis.configured ? "down" : "disabled"}
                statusLabel={smoke.redis.ok ? "Pass" : "Failed"}
                detail={`PING:${smoke.redis.ping ? "ok" : "no"} · TTL:${smoke.redis.setGetTtl ? "ok" : "no"} · NX:${smoke.redis.lockAcquire && smoke.redis.lockConflict && smoke.redis.lockRelease ? "ok" : "no"}`}
                lastChecked={formatDateTime(smoke.checkedAt)}
              />
            </div>
          )}

          <div className="grid gap-3">
            <AdminHealthIndicator
              name="Cloud Firestore"
              status={overview.counts.partial ? "degraded" : "healthy"}
              statusLabel={overview.counts.partial ? "Partial" : "Reachable"}
              detail="asia-southeast1 · Document database"
              lastChecked="Live query"
            />
            <AdminHealthIndicator
              name="Upstash Redis REST Cluster"
              status={overview.redisConfigured ? (overview.redisReachable ? "healthy" : "down") : "disabled"}
              statusLabel={
                overview.redisConfigured
                  ? overview.redisReachable
                    ? "Online"
                    : "Offline"
                  : "Not configured"
              }
              detail={overview.redisConfigured ? "Transient research cache & rate limiting" : "No REST credentials configured"}
            />
            <AdminHealthIndicator
              name="Research Safety Kill Switch"
              status={overview.ai.enabled ? "configured" : "disabled"}
              statusLabel={overview.ai.enabled ? "Enabled" : "Paused"}
              detail="AI_INSPECTIONS_ENABLED runtime policy"
            />
          </div>
        </div>
      )}

      {/* VIEW 6: USAGE EVENTS */}
      {view === "usage" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              Recorded operational audit log
            </h3>
            <span className="text-xs text-[var(--ink-muted)] tabular-nums">
              {usage.items.length} event(s)
            </span>
          </div>

          {usage.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-light)] bg-[var(--surface-0)] p-8 text-center text-xs sm:text-sm text-[var(--ink-secondary)]">
              No data yet
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table
                  head={["Timestamp", "Event type", "Provider / model", "Execution details"]}
                  empty="No data yet"
                  rows={usage.items.map((u) => [
                    formatDateTime(u.timestamp),
                    <span key="type" className="bg-[var(--surface-2)] px-2 py-0.5 rounded text-xs font-mono">
                      {u.type}
                    </span>,
                    u.provider ? <span className="font-mono">{`${u.provider} / ${u.model ?? "?"}`}</span> : "—",
                    [
                      u.cacheEvent && `cache ${u.cacheEvent}`,
                      u.fallback && "fallback used",
                      u.webSearchUsed && "web search",
                      u.success === false && `failed ${u.code ?? ""}`,
                    ]
                      .filter(Boolean)
                      .join(", ") || "Normal execution",
                  ])}
                />
              </div>

              <div className="md:hidden space-y-3">
                {usage.items.map((u) => (
                  <MobileDataCard
                    key={u.id}
                    title={u.type}
                    subtitle={u.provider ? `${u.provider} / ${u.model ?? "?"}` : "System event"}
                    metadata={[
                      { label: "Timestamp", value: formatDateTime(u.timestamp) },
                      {
                        label: "Details",
                        value:
                          [
                            u.cacheEvent && `cache ${u.cacheEvent}`,
                            u.fallback && "fallback",
                            u.webSearchUsed && "web search",
                            u.success === false && `failed ${u.code ?? ""}`,
                          ]
                            .filter(Boolean)
                            .join(", ") || "Normal",
                      },
                    ]}
                  />
                ))}
              </div>
            </>
          )}

          {moreButton(usage)}
        </div>
      )}
    </div>
  );
}
