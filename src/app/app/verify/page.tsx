"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Globe, MessageSquare, ArrowRight, ShieldAlert, AlertCircle, RotateCw } from "lucide-react";
import { useApi, type Inspection } from "@/lib/inspections-client";
import { useOnline } from "@/lib/pwa/pwa-state";
import { validateUrl } from "@/lib/engine/url";
import { MIN_TEXT_LENGTH } from "@/lib/engine/request";
import { MAX_TEXT_LENGTH } from "@/lib/engine/text";
import { AppPageHeader } from "@/components/ui/AppPageHeader";
import { InternyraMark } from "@/components/brand/InternyraMark";

export default function VerifyPage() {
  const api = useApi();
  const router = useRouter();
  const online = useOnline();
  const [mode, setMode] = useState<"link" | "message">("link");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [recruiterName, setRecruiterName] = useState("");
  const [recruiterEmail, setRecruiterEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !online) return;
    setError(null);

    if (mode === "link") {
      const v = validateUrl(url.trim());
      if (!v.ok) return setError(v.message);
    } else if (text.trim().length < MIN_TEXT_LENGTH) {
      return setError(
        `Paste at least ${MIN_TEXT_LENGTH} characters so there is sufficient text to examine.`
      );
    }

    setBusy(true);
    const r = await api<{ inspection: Inspection }>("/api/inspections", {
      method: "POST",
      body: {
        kind: mode,
        ...(mode === "link" ? { url: url.trim() } : { text: text.trim() }),
        claimedCompany: companyName.trim() || undefined,
        claimedRole: roleTitle.trim() || undefined,
        recruiterName: recruiterName.trim() || undefined,
        recruiterEmail: recruiterEmail.trim() || undefined,
      },
    });
    if (!r.ok) {
      setError(r.message || "Failed to submit inspection. Please try again.");
      setBusy(false);
      return;
    }
    router.push(`/app/reports/${encodeURIComponent(r.data.inspection.id)}?start=1`);
  };

  const fieldClasses =
    "w-full rounded-xl border border-[var(--border-light)] bg-[var(--surface-1)] px-3.5 py-2.5 text-xs sm:text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-glow)] focus:outline-none transition-all";
  const labelClasses = "mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]";

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in pb-12">
      <AppPageHeader
        title="New inspection"
        eyebrow="Submit an opportunity"
      />

      {/* Privacy & Security Notice */}
      <div
        className="flex items-start gap-3 rounded-2xl border border-[var(--status-review-border)] bg-[var(--status-review-bg)] p-4 text-xs sm:text-sm text-[var(--status-review-text)] leading-relaxed"
        role="note"
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-review-icon)]" aria-hidden="true" />
        <p>
          <strong>Confidentiality notice:</strong> You paste the text directly yourself. Remove passwords, OTPs, banking details, and ID numbers before submitting. Submitted message text is discarded once your report finishes.
        </p>
      </div>

      {/* Mode Switcher Tabs */}
      <div
        role="group"
        aria-label="What are you checking?"
        className="inline-flex rounded-full border border-[var(--border-light)] bg-[var(--surface-1)] p-1 text-xs font-medium"
      >
        <button
          type="button"
          aria-pressed={mode === "link"}
          onClick={() => {
            setMode("link");
            setError(null);
          }}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 transition-all ${
            mode === "link"
              ? "bg-[var(--surface-0)] text-[var(--ink-primary)] font-semibold shadow-xs"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Internship link</span>
        </button>
        <button
          type="button"
          aria-pressed={mode === "message"}
          onClick={() => {
            setMode("message");
            setError(null);
          }}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 transition-all ${
            mode === "message"
              ? "bg-[var(--surface-0)] text-[var(--ink-primary)] font-semibold shadow-xs"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Message or email</span>
        </button>
      </div>

      {!online && (
        <p
          role="alert"
          className="rounded-2xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-4 text-xs text-[var(--status-risk-text)]"
        >
          You&apos;re offline. Starting a new inspection requires an active internet connection.
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-4 text-xs text-[var(--status-risk-text)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-risk-icon)]" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Submission Form */}
      <form
        onSubmit={submit}
        className="space-y-5 glass-card p-5 sm:p-7"
        noValidate
      >
        {mode === "link" ? (
          <div className="space-y-1.5">
            <label htmlFor="v-url" className={labelClasses}>
              Internship or job link <span className="text-[var(--status-risk-text)]">*</span>
            </label>
            <input
              id="v-url"
              type="url"
              inputMode="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://company.com/careers/software-intern"
              className={fieldClasses}
            />
            <p className="text-xs text-[var(--ink-muted)] pt-0.5">
              Works with direct company portals, LinkedIn/Internshala links, or form URLs. Redirects are safely followed and shown in your report.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="v-text" className={labelClasses}>
                Message content <span className="text-[var(--status-risk-text)]">*</span>
              </label>
              <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
                {text.length}/{MAX_TEXT_LENGTH}
              </span>
            </div>
            <textarea
              id="v-text"
              rows={7}
              required
              maxLength={MAX_TEXT_LENGTH}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste the email, WhatsApp message, Telegram outreach, or offer letter details here..."
              className={fieldClasses}
            />
          </div>
        )}

        <details className="pt-3 border-t border-[var(--border-subtle)] group">
          <summary className="cursor-pointer list-none text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center justify-between [&::-webkit-details-marker]:hidden">
            <span>Optional context (helps narrow company and recruiter corroboration)</span>
            <span className="text-[var(--brand-ink)] group-open:hidden">+ Add details</span>
            <span className="text-[var(--ink-muted)] hidden group-open:inline">− Hide details</span>
          </summary>
          <div className="grid gap-4 sm:grid-cols-2 mt-4">
            <div>
              <label htmlFor="v-co" className={labelClasses}>
                Company name
              </label>
              <input
                id="v-co"
                type="text"
                maxLength={120}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g., Acme Systems Pvt Ltd"
                className={fieldClasses}
              />
            </div>
            <div>
              <label htmlFor="v-role" className={labelClasses}>
                Role or listing title
              </label>
              <input
                id="v-role"
                type="text"
                maxLength={120}
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g., Software Engineering Intern"
                className={fieldClasses}
              />
            </div>
            <div>
              <label htmlFor="v-recruiter" className={labelClasses}>
                Recruiter name
              </label>
              <input
                id="v-recruiter"
                type="text"
                maxLength={120}
                value={recruiterName}
                onChange={(e) => setRecruiterName(e.target.value)}
                placeholder="e.g., Priya Nair"
                className={fieldClasses}
              />
            </div>
            <div>
              <label htmlFor="v-recruiter-email" className={labelClasses}>
                Recruiter email
              </label>
              <input
                id="v-recruiter-email"
                type="email"
                maxLength={160}
                value={recruiterEmail}
                onChange={(e) => setRecruiterEmail(e.target.value)}
                placeholder="e.g., talent@company.com"
                className={fieldClasses}
              />
            </div>
          </div>
        </details>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
          <p className="inline-flex items-center gap-2 text-xs text-[var(--ink-muted)]">
            <InternyraMark size={16} state={busy ? "scanning" : "static"} className="text-[var(--brand-ink)]" />
            <span>Typically completes in 10–25 seconds from accessible public sources.</span>
          </p>
          <button
            type="submit"
            disabled={busy || !online}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--brand-primary)] px-6 py-2.5 text-xs sm:text-sm font-semibold text-white transition-all hover:bg-[var(--brand-hover)] shadow-xs active:scale-[0.98] disabled:opacity-50"
          >
            {busy ? <RotateCw className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            <span>{busy ? "Analyzing…" : "Run inspection"}</span>
            {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </form>
    </div>
  );
}
