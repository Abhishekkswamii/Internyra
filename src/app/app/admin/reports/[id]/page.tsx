"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ShieldAlert, Activity, AlertCircle } from "lucide-react";
import { useAuth } from "@/lib/firebase/auth-context";
import { useApi, type Inspection } from "@/lib/inspections-client";
import { ASSESSMENT_META, CONFIDENCE_LABEL, formatDateTime } from "@/components/report/meta";
import { ResearchPanel } from "@/components/report/ResearchPanel";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function AdminInspectionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { isAdmin, loading } = useAuth();
  const api = useApi();
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    if (!isAdmin) return;
    let alive = true;
    void api<{ inspection: Inspection }>(`/api/admin/inspections/${encodeURIComponent(id)}`, { forceToken: true }).then((res) => {
      if (!alive) return;
      if (!res.ok) {
        setErr(res.message);
        setState("error");
      } else {
        setInspection(res.data.inspection);
        setState("ready");
      }
    });
    return () => {
      alive = false;
    };
  }, [isAdmin, id, api]);

  if (loading || (isAdmin && state === "loading")) {
    return (
      <div className="max-w-5xl mx-auto py-10 space-y-6 animate-pulse">
        <div className="h-8 w-40 rounded-lg bg-[var(--surface-2)]" />
        <div className="h-44 rounded-2xl bg-[var(--surface-2)]" />
        <div className="h-64 rounded-2xl bg-[var(--surface-2)]" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-20 text-center">
        <div className="mx-auto grid place-items-center w-12 h-12 rounded-2xl bg-[var(--status-risk-bg)] border border-[var(--status-risk-border)] text-[var(--status-risk-text)]">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-semibold text-[var(--ink-primary)]">Administrator access required</h1>
        <Link
          href="/app"
          className="inline-flex rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-secondary)] transition-colors"
        >
          Return to workspace
        </Link>
      </div>
    );
  }

  if (state === "error" || !inspection) {
    return (
      <div className="max-w-3xl mx-auto py-12 space-y-4">
        <Link
          href="/app/admin"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--brand-primary)]"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to operations console</span>
        </Link>
        <div
          role="alert"
          className="rounded-2xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-6 text-sm text-[var(--status-risk-text)]"
        >
          {err ?? "Inspection record not found."}
        </div>
      </div>
    );
  }

  const report = inspection.case?.report;
  const assessMeta = report ? ASSESSMENT_META[report.assessment.assessment] : null;

  return (
    <div className="max-w-5xl mx-auto space-y-7 pb-14 animate-fade-in">
      {/* Top Breadcrumb + Status Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/app/admin"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--brand-primary)]"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to operations console</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge inspectionStatus={inspection.status} />
          {inspection.research?.status && <StatusBadge researchStatus={inspection.research.status} />}
          <span className="text-xs text-[var(--ink-muted)] font-mono">
            Updated {formatDateTime(inspection.updatedAt)}
          </span>
        </div>
      </div>

      {/* Primary Investigation Report (matches Student View + Admin Diagnostics open) */}
      {inspection.research ? (
        <ResearchPanel research={inspection.research} inspection={inspection} mode="admin" />
      ) : (
        <div className="rounded-2xl border border-dashed border-[var(--border-light)] bg-[var(--surface-0)] p-6 text-xs sm:text-sm text-[var(--ink-secondary)]">
          No AI research report is stored on this record (current state: <span className="font-mono font-semibold">{inspection.status}</span>). Review the execution telemetry below.
        </div>
      )}

      {/* Internal Operations Telemetry & Diagnostics */}
      <section
        className="rounded-2xl border border-[var(--border-medium)] bg-[var(--surface-0)] p-5 sm:p-6 space-y-5"
        data-testid="admin-telemetry-panel"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--brand-primary)]" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
              Internal execution telemetry &amp; ownership
            </h2>
          </div>
          <span className="text-xs font-mono text-[var(--ink-muted)]">
            {inspection.id}
          </span>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <dt className="font-medium text-[var(--ink-muted)]">Student owner UID</dt>
            <dd className="font-mono text-[var(--ink-primary)] break-all mt-0.5">{inspection.ownerUid}</dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--ink-muted)]">Provider / model</dt>
            <dd className="font-mono text-[var(--ink-primary)] mt-0.5">
              {inspection.provider ? `${inspection.provider} (${inspection.model})` : "Not run"}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--ink-muted)]">Latency &amp; attempts</dt>
            <dd className="font-mono text-[var(--ink-primary)] mt-0.5 tabular-nums">
              {inspection.researchMs ? `${inspection.researchMs} ms` : "—"} · {inspection.attempts} attempt(s)
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--ink-muted)]">Redis cache</dt>
            <dd className="font-mono text-[var(--ink-primary)] mt-0.5">
              {inspection.fromCache
                ? `Hit (${inspection.cacheAgeSeconds ?? 0}s age)`
                : inspection.cacheUnavailable
                  ? "Degraded / unavailable"
                  : "Cache miss"}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--ink-muted)]">Web search grounding</dt>
            <dd className="font-mono text-[var(--ink-primary)] mt-0.5">
              {inspection.webSearchUsed ? "Executed" : "Not executed"}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--ink-muted)]">Fallback triggered</dt>
            <dd className="font-mono text-[var(--ink-primary)] mt-0.5">
              {inspection.fallbackOccurred ? inspection.fallbackReason ?? "Yes" : "No"}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--ink-muted)]">Correlation ID</dt>
            <dd className="font-mono text-[var(--ink-primary)] mt-0.5 break-all">
              {inspection.correlationId ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[var(--ink-muted)]">Message privacy purge</dt>
            <dd className="font-mono text-[var(--ink-primary)] mt-0.5">
              {inspection.inputType === "message"
                ? `Purged (${inspection.submission.textLength ?? 0} chars)`
                : "URL input"}
            </dd>
          </div>
        </dl>

        {inspection.submission.url && (
          <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-3.5 text-xs space-y-1">
            <p className="font-medium text-[var(--ink-muted)]">Submitted URL</p>
            <p className="font-mono text-[var(--ink-primary)] break-all">{inspection.submission.url}</p>
          </div>
        )}

        {inspection.error && (
          <div className="rounded-xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-4 flex items-start gap-3 text-xs text-[var(--status-risk-text)]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--status-risk-icon)]" />
            <div className="space-y-1">
              <p className="font-semibold font-mono">
                Failure · {inspection.error.code} {inspection.error.stage ? `@ ${inspection.error.stage}` : ""}
              </p>
              <p>{inspection.error.message}</p>
              {inspection.error.correlationId && (
                <p className="font-mono text-xs">Correlation ID: {inspection.error.correlationId}</p>
              )}
            </div>
          </div>
        )}

        {inspection.stageTimeline && inspection.stageTimeline.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--ink-muted)]">Execution stage timeline</p>
            <div className="flex flex-wrap gap-2 text-xs font-mono">
              {inspection.stageTimeline.map((st, idx) => (
                <span
                  key={`${st.stage}-${idx}`}
                  className={`rounded-lg border px-2.5 py-1 ${
                    st.status === "failed"
                      ? "bg-[var(--status-risk-bg)] border-[var(--status-risk-border)] text-[var(--status-risk-text)]"
                      : "bg-[var(--surface-1)] border-[var(--border-light)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {st.stage}: {st.status}
                  {st.detail ? ` (${st.detail})` : ""}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Local Heuristic Case Summary if present */}
      {report && assessMeta && (
        <section className={`rounded-2xl border p-5 space-y-1.5 ${assessMeta.banner}`}>
          <p className="text-xs font-medium opacity-80">
            Local deterministic verification summary
          </p>
          <p className="text-sm font-semibold">{assessMeta.label}</p>
          <p className="text-xs opacity-90">
            {report.assessment.confidence ? CONFIDENCE_LABEL[report.assessment.confidence] : "No confidence level"} · {report.assessment.summary}
          </p>
        </section>
      )}
    </div>
  );
}
