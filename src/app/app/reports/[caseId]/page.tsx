"use client";

import { useCallback, useEffect, useRef, useState, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Download,
  Trash2,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Calendar,
  Globe,
  Info,
  RotateCw,
  FileSearch,
  Printer,
} from "lucide-react";
import type { CheckStatus, Evidence, Finding, VerificationReport } from "@/types/verification";
import { useAiStatus, useApi, useInspection, type Inspection } from "@/lib/inspections-client";
import { useAuth } from "@/lib/firebase/auth-context";
import { ResearchPanel } from "@/components/report/ResearchPanel";
import { InspectionStatusView } from "@/components/report/InspectionStatusView";
import {
  ASSESSMENT_META,
  CHECK_STATUS_META,
  CONFIDENCE_LABEL,
  LIFECYCLE_LABEL,
  PROVENANCE_LABEL,
  SEVERITY_META,
  caseTitle,
  formatDateTime,
} from "@/components/report/meta";

type Tab = "overview" | "findings" | "evidence" | "checks" | "limitations";

const ID_PATTERN = /^insp_[A-Za-z0-9-]{8,64}$/;

function NotFound({ invalid }: { invalid: boolean }) {
  return (
    <div className="py-20 text-center space-y-4" data-testid="report-not-found">
      <h2 className="text-xl font-semibold text-[var(--ink-primary)]">
        {invalid ? "This report link isn't valid" : "Report not found"}
      </h2>
      <p className="text-xs sm:text-sm text-[var(--ink-secondary)] max-w-md mx-auto">
        {invalid
          ? "The address doesn't contain a valid report ID. Check that the whole link was copied."
          : "There is no report with this ID in your account. It may have been deleted, or it belongs to a different account."}
      </p>
      <Link
        href="/app"
        className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-secondary)] transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>Back to workspace</span>
      </Link>
    </div>
  );
}

function exportCase(c: unknown, id: string) {
  const blob = new Blob([JSON.stringify(c, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `internyra-${id}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function FindingCard({ finding, onEvidence }: { finding: Finding; onEvidence: (id: string) => void }) {
  const sev = SEVERITY_META[finding.severity];
  const Icon = sev.icon;
  return (
    <div
      className="rounded-2xl border border-[var(--border-light)] bg-[var(--surface-0)] p-4 sm:p-5 space-y-3"
      data-testid="finding-card"
    >
      <div className="flex items-start gap-2.5">
        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${sev.iconColor}`} />
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-[var(--ink-primary)] break-words">{finding.title}</h4>
          <span className="text-xs text-[var(--ink-muted)]">
            {sev.label} · <span className="font-mono">{finding.ruleId}</span>
          </span>
        </div>
      </div>
      <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">{finding.explanation}</p>
      {finding.evidenceIds.length > 0 && (
        <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap gap-1.5 text-xs">
          <span className="text-[var(--ink-muted)]">Evidence:</span>
          {finding.evidenceIds.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onEvidence(id)}
              className="font-mono font-semibold text-[var(--brand-primary)] hover:underline"
            >
              {id}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ReportDetailContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const api = useApi();
  const { user, loading: authLoading } = useAuth();
  const aiEnabled = useAiStatus();
  const rawId = typeof params?.caseId === "string" ? params.caseId : "";
  let id = rawId;
  try {
    id = decodeURIComponent(rawId);
  } catch {
    id = "";
  }
  const validId = ID_PATTERN.test(id);
  const wantsStart = searchParams.get("start") === "1";

  const { state, reload, setState } = useInspection(validId ? id : undefined);
  const [starting, setStarting] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [focusEvidence, setFocusEvidence] = useState<string | null>(null);
  const [localExpanded, setLocalExpanded] = useState<boolean | null>(null);
  const autoStarted = useRef(false);

  const start = useCallback(
    async (refresh = false) => {
      setRunError(null);
      setStarting(true);
      const r = await api<{ inspection: Inspection }>(`/api/inspections/${encodeURIComponent(id)}/run`, {
        method: "POST",
        body: { refresh },
        forceToken: true,
      });
      setStarting(false);
      if (r.ok) setState({ status: "ready", data: r.data.inspection });
      else {
        if (r.code !== "ALREADY_RUNNING") setRunError(r.message);
        void reload();
      }
    },
    [api, id, reload, setState]
  );

  useEffect(() => {
    if (!wantsStart || autoStarted.current || aiEnabled !== true || state.status !== "ready" || state.data.status !== "queued") return;
    autoStarted.current = true;
    void start(false);
  }, [wantsStart, aiEnabled, state, start]);

  useEffect(() => {
    if (activeTab === "evidence" && focusEvidence) {
      const el = document.getElementById(`evidence-${focusEvidence}`);
      el?.scrollIntoView({ block: "center" });
      el?.focus();
    }
  }, [activeTab, focusEvidence]);

  if (!validId) return <NotFound invalid />;

  if (authLoading || state.status === "loading") {
    return (
      <div className="max-w-5xl mx-auto py-8 animate-pulse space-y-6">
        <div className="h-32 bg-[var(--surface-2)] rounded-2xl" />
        <div className="h-48 bg-[var(--surface-2)] rounded-2xl" />
      </div>
    );
  }
  if (!user) return <NotFound invalid={false} />;
  if (state.status === "error") {
    if (state.code === "NOT_FOUND") return <NotFound invalid={false} />;
    return (
      <div className="py-12 max-w-xl mx-auto text-center space-y-3" role="alert">
        <p className="text-sm text-[var(--ink-secondary)]">{state.message}</p>
        <button
          type="button"
          onClick={() => void reload()}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-light)] bg-[var(--surface-0)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)]"
        >
          <RotateCw className="w-3.5 h-3.5" />
          Try again
        </button>
      </div>
    );
  }

  const inspection = state.data;

  const handleDelete = async () => {
    if (!window.confirm("Delete this report permanently from your account? This can't be undone.")) return;
    const r = await api(`/api/inspections/${encodeURIComponent(inspection.id)}`, { method: "DELETE" });
    if (r.ok) {
      router.push("/app");
      return;
    }
    setRunError(r.message);
  };

  const currentCase = inspection.case;
  if (inspection.status !== "completed" || (!currentCase?.report && !inspection.research)) {
    return (
      <InspectionStatusView
        inspection={inspection}
        aiEnabled={aiEnabled}
        starting={starting}
        runError={runError}
        onStart={() => void start(false)}
        onDelete={() => void handleDelete()}
      />
    );
  }

  const report: VerificationReport | undefined = currentCase?.report;
  const a = report?.assessment;
  const meta = a ? ASSESSMENT_META[a.assessment] : ASSESSMENT_META.INSUFFICIENT_DATA;
  const AssessIcon = meta.icon;
  const s = currentCase?.submission;
  const countBy = (st: CheckStatus) => (report?.checks ?? []).filter((c) => c.status === st).length;
  const SEVERITY_ORDER = ["HIGH", "MEDIUM", "LOW", "INFO"];
  const keyFindings: Finding[] = (report?.findings ?? [])
    .filter((f) => f.kind !== "OBSERVATION")
    .sort((x, y) => SEVERITY_ORDER.indexOf(x.severity) - SEVERITY_ORDER.indexOf(y.severity));
  const overviewFindings: Finding[] = keyFindings.length ? keyFindings : (report?.findings ?? []).slice(0, 4);
  const evidenceById = new Map<string, Evidence>((report?.evidence ?? []).map((e) => [e.id, e]));
  const findingById = new Map<string, Finding>((report?.findings ?? []).map((f) => [f.id, f]));

  const showEvidence = (evId: string) => {
    setFocusEvidence(evId);
    setActiveTab("evidence");
  };

  const hasResearch = Boolean(inspection.research);
  const showLocalSection = Boolean(report) && (localExpanded ?? !hasResearch);

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "findings", label: `Findings (${report?.findings.length ?? 0})` },
    { id: "evidence", label: `Evidence (${report?.evidence.length ?? 0})` },
    { id: "checks", label: `Checks (${report?.checks.length ?? 0})` },
    { id: "limitations", label: "Limitations" },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/app"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--brand-primary)] transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to workspace</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface-0)] border border-[var(--border-light)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-2)] transition-colors"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print report</span>
          </button>

          <button
            type="button"
            onClick={() => exportCase(inspection, inspection.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface-0)] border border-[var(--border-light)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-2)] transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDelete()}
            title="Delete this report"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-light)] bg-[var(--surface-0)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--status-risk-text)] hover:bg-[var(--status-risk-bg)] hover:border-[var(--status-risk-border)] transition-colors"
            aria-label="Delete report"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>

      {runError && (
        <p
          role="alert"
          className="rounded-2xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-4 text-xs sm:text-sm text-[var(--status-risk-text)]"
        >
          {runError}
        </p>
      )}

      {/* Primary AI Research Report */}
      {inspection.research && (
        <ResearchPanel
          research={inspection.research}
          inspection={inspection}
          onRefresh={() => void start(true)}
          refreshing={starting}
          mode="student"
        />
      )}

      {/* Local Heuristic & Structural Checks (Collapsed cleanly beneath ResearchPanel when live research exists) */}
      {report && a && s && currentCase && (
      <section className="rounded-2xl border border-[var(--border-light)] bg-[var(--surface-0)] overflow-hidden">
        {hasResearch && (
          <button
            type="button"
            onClick={() => setLocalExpanded((cur) => !(cur ?? false))}
            aria-expanded={showLocalSection}
            className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--surface-1)] transition-colors"
          >
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                Local structural checks &amp; submission metadata
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                Automated heuristic rules ({meta.label}) and rule-by-rule check coverage
              </p>
            </div>
            {showLocalSection ? (
              <ChevronUp className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
            )}
          </button>
        )}

        {showLocalSection && (
          <div className={`space-y-6 ${hasResearch ? "p-5 sm:p-6 border-t border-[var(--border-subtle)]" : "p-5 sm:p-6"}`}>
            {/* Primary Assessment Banner */}
            <div className={`rounded-2xl p-5 border ${meta.banner}`} data-testid="report-assessment">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-xs font-medium opacity-80">
                    Local structural checks (no network lookups)
                  </span>
                  <div className="flex items-center gap-2.5">
                    <AssessIcon className={`w-5 h-5 shrink-0 ${meta.iconColor}`} />
                    <h2 className="text-lg sm:text-xl font-semibold tracking-tight" data-testid="assessment-badge">
                      {meta.label}
                    </h2>
                  </div>
                  <p className="text-xs opacity-90">
                    {a.confidence ? CONFIDENCE_LABEL[a.confidence] : "No calibrated confidence level"} · {meta.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono bg-[var(--surface-0)] px-3 py-1.5 rounded-xl border border-[var(--border-light)] text-[var(--ink-primary)]">
                  <div>
                    <span className="text-[var(--status-safe-text)] font-bold">{countBy("COMPLETED")}</span>
                    <span className="text-[var(--ink-muted)] ml-1">Completed</span>
                  </div>
                  <div className="h-3 w-px bg-[var(--border-light)]" />
                  <div>
                    <span className="text-[var(--ink-secondary)] font-bold">{countBy("UNAVAILABLE")}</span>
                    <span className="text-[var(--ink-muted)] ml-1">Unavailable</span>
                  </div>
                  <div className="h-3 w-px bg-[var(--border-light)]" />
                  <div>
                    <span className="text-[var(--ink-muted)] font-bold">{countBy("NOT_RUN")}</span>
                    <span className="text-[var(--ink-muted)] ml-1">Not Run</span>
                  </div>
                </div>
              </div>

              <p className="mt-3 text-xs sm:text-sm leading-relaxed opacity-95 max-w-4xl">
                {a.summary}
              </p>
            </div>

            {/* Target Opportunity Metadata Card */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-semibold text-[var(--ink-primary)] break-all">
                    {caseTitle(currentCase)}
                  </h2>
                  <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                    {currentCase.inputType === "link" ? "URL Target" : currentCase.inputType === "document" ? "Offer Document" : "Direct Message"}
                    {" · "}
                    {LIFECYCLE_LABEL[currentCase.lifecycle]}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)]">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{formatDateTime(report.generatedAt)}</span>
                  </span>
                  {s.displayHostname && (
                    <span className="flex items-center gap-1.5 break-all font-mono">
                      <Globe className="w-3.5 h-3.5 shrink-0" />
                      <span data-testid="report-hostname">{s.displayHostname}</span>
                    </span>
                  )}
                </div>
              </div>

              <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
                {s.originalUrl && (
                  <div className="sm:col-span-2 min-w-0">
                    <dt className="font-medium text-[var(--ink-muted)]">Submitted URL</dt>
                    <dd className="font-mono text-[var(--ink-primary)] break-all mt-0.5" data-testid="report-submitted-url">
                      {s.originalUrl}
                    </dd>
                    {s.normalizedUrl && s.normalizedUrl !== s.originalUrl && (
                      <dd className="font-mono text-[var(--ink-muted)] break-all mt-0.5">Normalized: {s.normalizedUrl}</dd>
                    )}
                  </div>
                )}
                {s.claimedCompany && (
                  <div>
                    <dt className="font-medium text-[var(--ink-muted)]">Claimed company</dt>
                    <dd className="text-[var(--ink-primary)] mt-0.5 break-words font-medium">{s.claimedCompany}</dd>
                  </div>
                )}
                {s.textLength !== undefined && (
                  <div>
                    <dt className="font-medium text-[var(--ink-muted)]">{s.documentName ? `Document: ${s.documentName}` : "Submitted text"}</dt>
                    <dd className="text-[var(--ink-primary)] mt-0.5 font-mono">{s.textLength.toLocaleString("en-US")} chars analyzed; only excerpts persisted</dd>
                  </div>
                )}
                <div>
                  <dt className="font-medium text-[var(--ink-muted)]">Report ID</dt>
                  <dd className="font-mono text-[var(--ink-muted)] mt-0.5 break-all" data-testid="report-case-id">{currentCase.id}</dd>
                </div>
                <div>
                  <dt className="font-medium text-[var(--ink-muted)]">Engine / ruleset</dt>
                  <dd className="font-mono text-[var(--ink-muted)] mt-0.5">{report.engineVersion} / {report.rulesetVersion}</dd>
                </div>
              </dl>
            </div>

            {/* Tabs */}
            <div className="flex gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] pb-2" role="tablist" aria-label="Local verification sections">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-selected={activeTab === t.id}
                  aria-controls={`panel-${t.id}`}
                  onClick={() => setActiveTab(t.id)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeTab === t.id
                      ? "bg-[var(--surface-accent)] text-[var(--brand-secondary)] font-semibold"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab === "overview" && (
              <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" className="space-y-5 animate-fade-in">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-4 sm:p-5 space-y-2.5">
                  <h3 className="text-xs font-semibold text-[var(--ink-primary)]">Assessment rationale</h3>
                  <ul className="space-y-1.5 text-xs text-[var(--ink-secondary)] list-disc pl-5">
                    {a.rationale.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                  <p className="text-xs font-mono text-[var(--ink-muted)]">Triggered rules: {a.triggeredRuleIds.join(", ")}</p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
                    {keyFindings.length ? "Risk signals & corroboration" : "Observed characteristics"}
                  </h3>
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    {overviewFindings.map((f) => (
                      <FindingCard key={f.id} finding={f} onEvidence={showEvidence} />
                    ))}
                  </div>
                  {!keyFindings.length && (
                    <p className="text-xs text-[var(--ink-muted)]">
                      No risk signals from local structural rules. That alone does not confirm an employer is genuine.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-4 sm:p-5 space-y-2">
                  <h3 className="text-xs font-semibold text-[var(--ink-primary)] flex items-center gap-2">
                    <Info className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
                    <span>Recommended follow-up checks</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[var(--ink-secondary)] list-disc pl-5">
                    {a.nextSteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === "findings" && (
              <div id="panel-findings" role="tabpanel" aria-labelledby="tab-findings" className="space-y-4 animate-fade-in">
                {report.findings.map((finding) => {
                  const sev = SEVERITY_META[finding.severity];
                  return (
                    <div key={finding.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-md border text-xs font-medium px-2 py-0.5 ${sev.badge}`}>
                            {finding.kind === "CORROBORATION" ? "Corroboration" : sev.label}
                          </span>
                          <span className="text-xs text-[var(--ink-muted)]">{formatDateTime(finding.detectedAt)}</span>
                        </div>
                        <span className="text-xs font-mono text-[var(--ink-muted)] bg-[var(--surface-2)] px-2 py-0.5 rounded">
                          {finding.ruleId} v{finding.ruleVersion} · {PROVENANCE_LABEL[finding.sourceType]}
                          {finding.confidence ? ` · ${CONFIDENCE_LABEL[finding.confidence]}` : ""}
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-semibold text-[var(--ink-primary)] break-words">{finding.title}</h3>

                      <div className="grid sm:grid-cols-3 gap-3 text-xs">
                        <div className="bg-[var(--surface-0)] p-3 rounded-lg border border-[var(--border-subtle)] space-y-1">
                          <p className="font-semibold text-[var(--ink-secondary)]">1. Observation</p>
                          <p className="text-[var(--ink-primary)] leading-relaxed break-words font-mono">{finding.observationSummary}</p>
                        </div>
                        <div className="bg-[var(--surface-0)] p-3 rounded-lg border border-[var(--border-subtle)] space-y-1">
                          <p className="font-semibold text-[var(--ink-secondary)]">2. Interpretation</p>
                          <p className="text-[var(--ink-secondary)] leading-relaxed">{finding.explanation}</p>
                        </div>
                        <div className="bg-[var(--surface-0)] p-3 rounded-lg border border-[var(--border-subtle)] space-y-1">
                          <p className="font-semibold text-[var(--ink-secondary)]">3. Limitation</p>
                          <p className="text-[var(--ink-secondary)] leading-relaxed">{finding.limitation}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-[var(--ink-muted)]">Evidence:</span>
                        {finding.evidenceIds.length === 0 ? (
                          <span className="text-[var(--ink-muted)]">No independent record; see limitation</span>
                        ) : (
                          finding.evidenceIds.map((evId) => (
                            <button
                              key={evId}
                              type="button"
                              onClick={() => showEvidence(evId)}
                              className="font-mono font-semibold text-[var(--brand-primary)] hover:underline"
                            >
                              {evId}: {evidenceById.get(evId)?.title ?? "record"}
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === "evidence" && (
              <div id="panel-evidence" role="tabpanel" aria-labelledby="tab-evidence" className="space-y-4 animate-fade-in">
                {report.evidence.length === 0 && (
                  <p className="text-xs text-[var(--ink-muted)]">No evidence records. See Limitations tab for unavailable checks.</p>
                )}
                {report.evidence.map((ev: Evidence) => (
                  <div
                    key={ev.id}
                    id={`evidence-${ev.id}`}
                    tabIndex={-1}
                    className={`rounded-xl border bg-[var(--surface-1)] p-4 sm:p-5 space-y-3 outline-none ${
                      focusEvidence === ev.id ? "border-[var(--brand-primary)] ring-2 ring-[var(--brand-glow)]" : "border-[var(--border-subtle)]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileSearch className="w-4 h-4 text-[var(--brand-primary)] shrink-0" />
                        <h3 className="text-xs sm:text-sm font-semibold text-[var(--ink-primary)] break-words font-mono">
                          <span className="text-[var(--brand-primary)] mr-1.5">{ev.id}</span>
                          {ev.title}
                        </h3>
                      </div>
                      <span className="text-xs text-[var(--ink-muted)] bg-[var(--surface-2)] px-2 py-0.5 rounded">
                        {PROVENANCE_LABEL[ev.provenance]} · {ev.retrievalStatus === "LOCAL_ANALYSIS" ? `analysed locally ${formatDateTime(ev.capturedAt)}` : ev.retrievalStatus === "RETRIEVED" ? `retrieved ${formatDateTime(ev.capturedAt)}` : ev.retrievalStatus.toLowerCase()}
                      </span>
                    </div>

                    {ev.sourceUrl && (
                      <p className="text-xs text-[var(--ink-secondary)] break-all font-mono">
                        <span className="font-semibold text-[var(--ink-primary)]">{ev.retrievalStatus === "RETRIEVED" ? "Source URL: " : "Submitted URL (not fetched): "}</span>
                        <span>{ev.sourceUrl}</span>
                      </p>
                    )}

                    {ev.excerpt && (
                      <blockquote className="border-l-2 border-[var(--brand-primary)] pl-3 text-xs text-[var(--ink-primary)] bg-[var(--surface-0)] py-2 rounded-r font-mono break-words">
                        {ev.excerpt}
                      </blockquote>
                    )}

                    {ev.data && (
                      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs font-mono">
                        {Object.entries(ev.data).map(([k, v]) => (
                          <div key={k} className="contents">
                            <dt className="text-[var(--ink-muted)]">{k}:</dt>
                            <dd className="text-[var(--ink-primary)] break-all">{v === null ? "—" : String(v)}</dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    <p className="text-xs text-[var(--ink-muted)] pt-2 border-t border-[var(--border-subtle)]">
                      Supports: {ev.findingIds.map((fId) => findingById.get(fId)?.title ?? fId).join("; ") || "no finding"}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "checks" && (
              <div id="panel-checks" role="tabpanel" aria-labelledby="tab-checks" className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-4 sm:p-5 divide-y divide-[var(--border-subtle)] animate-fade-in">
                <div className="pb-3 mb-2">
                  <h3 className="text-xs font-semibold text-[var(--ink-primary)]">Check coverage</h3>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Every local structural check registered in the heuristic engine and whether it ran.
                  </p>
                </div>

                {(["COMPLETED", "PARTIAL", "FAILED", "UNAVAILABLE", "NOT_RUN"] as CheckStatus[]).flatMap((status) =>
                  report.checks
                    .filter((c) => c.status === status)
                    .map((check) => {
                      const st = CHECK_STATUS_META[check.status];
                      const StIcon = st.icon;
                      return (
                        <div key={check.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3" data-testid={`check-${check.id}`}>
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-medium text-[var(--ink-muted)] bg-[var(--surface-2)] px-2 py-0.5 rounded">
                                {check.category}
                              </span>
                              <h4 className="text-xs font-semibold text-[var(--ink-primary)] font-mono">{check.name}</h4>
                            </div>
                            <p className="text-xs text-[var(--ink-secondary)]">{check.summary}</p>
                            {check.reason && <p className="text-xs text-[var(--ink-muted)]">{check.reason}</p>}
                          </div>
                          <span className={`shrink-0 self-start sm:self-center inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border ${st.badge}`}>
                            <StIcon className={`w-3.5 h-3.5 ${st.iconColor}`} />
                            <span>{st.label}</span>
                          </span>
                        </div>
                      );
                    })
                )}
              </div>
            )}

            {activeTab === "limitations" && (
              <div id="panel-limitations" role="tabpanel" aria-labelledby="tab-limitations" className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-4 sm:p-5 space-y-3 animate-fade-in">
                <div>
                  <h3 className="text-xs font-semibold text-[var(--ink-primary)]">Limitations</h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    What local heuristic rules cannot verify on their own.
                  </p>
                </div>
                <ul className="space-y-2 text-xs text-[var(--ink-secondary)] leading-relaxed">
                  {report.limitations.map((l) => (
                    <li key={l} className="p-3 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)]">{l}</li>
                  ))}
                  <li className="p-3 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)]">
                    This report is stored privately in your Internyra account (Cloud Firestore). You can delete it at any time.
                  </li>
                </ul>
              </div>
            )}
          </div>
        )}
      </section>
      )}
    </div>
  );
}

export default function ReportDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto py-8 animate-pulse space-y-6">
          <div className="h-32 bg-[var(--surface-2)] rounded-2xl" />
          <div className="h-48 bg-[var(--surface-2)] rounded-2xl" />
        </div>
      }
    >
      <ReportDetailContent />
    </Suspense>
  );
}
