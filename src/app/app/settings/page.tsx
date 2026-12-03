"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  LogOut,
  Trash2,
  Shield,
  User,
  Smartphone,
  Database,
  Lock,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  ExternalLink,
  SunMoon,
  Copy,
  Check,
} from "lucide-react";
import { useAuth } from "@/lib/firebase/auth-context";
import { InstallCard } from "@/components/pwa/InstallCard";
import { useApi } from "@/lib/inspections-client";
import { AppPageHeader } from "@/components/ui/AppPageHeader";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

export default function SettingsPage() {
  const router = useRouter();
  const api = useApi();
  const { user, logout, resetPassword } = useAuth();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const providerNames =
    user?.providerData.map((p) => (p.providerId === "google.com" ? "Google" : "Email & Password")).join(", ") ||
    "Email & Password";

  const isEmailVerified = user?.emailVerified;

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setResetBusy(true);
    setError(null);
    const r = await resetPassword(user.email);
    setResetBusy(false);
    if (r.ok) {
      setResetSent(true);
    } else {
      setError(r.code === "RATE_LIMITED" ? "Too many reset attempts. Please wait." : "Could not send reset email.");
    }
  };

  const deleteAccount = async () => {
    setBusy(true);
    setError(null);
    const r = await api<{ ok: boolean; inspectionsDeleted: number }>("/api/user/account", {
      method: "DELETE",
      forceToken: true,
    });
    if (!r.ok) {
      setError(r.message);
      setBusy(false);
      setConfirmingDelete(false);
      return;
    }
    await logout().catch(() => {});
    router.replace("/");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 animate-fade-in pb-12">
      <AppPageHeader
        title="Settings"
        eyebrow="Account & preferences"
      />

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-4 text-xs sm:text-sm text-[var(--status-risk-text)]"
        >
          {error}
        </div>
      )}

      {/* 1. Appearance / Theme */}
      <section className="space-y-3" aria-labelledby="theme-heading">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2">
          <SunMoon className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
          <h2 id="theme-heading" className="text-sm font-semibold text-[var(--ink-primary)]">
            Appearance
          </h2>
        </div>

        <div className="glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Workspace theme</h3>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed max-w-md">
              Choose Light, Dark, or match your operating system across the student workspace, reports, and operations console.
            </p>
          </div>
          <div className="shrink-0">
            <ThemeToggle />
          </div>
        </div>
      </section>

      {/* 2. Account Profile */}
      <section className="space-y-3" aria-label="Account">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2">
          <User className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
          <h2 id="acct-heading" className="text-sm font-semibold text-[var(--ink-primary)]">
            Account profile
          </h2>
        </div>

        <div className="glass-card p-5 sm:p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <span className="text-xs font-medium text-[var(--ink-muted)]">Signed-in email</span>
              <p className="text-sm font-semibold text-[var(--ink-primary)] mt-0.5 truncate" data-testid="account-email">
                {user?.email ?? "unknown"}
              </p>
            </div>
            <div>
              <span className="text-xs font-medium text-[var(--ink-muted)]">Authentication provider</span>
              <p className="text-sm font-medium text-[var(--ink-primary)] mt-0.5">
                {providerNames}
              </p>
            </div>
            <div>
              <span className="text-xs font-medium text-[var(--ink-muted)]">Email verification</span>
              <div className="flex items-center gap-1.5 mt-0.5 text-sm">
                {isEmailVerified ? (
                  <span className="inline-flex items-center gap-1.5 text-[var(--status-verified-text)] font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-verified-icon)]" />
                    <span>Verified</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[var(--status-review-text)] font-medium">
                    <AlertTriangle className="w-3.5 h-3.5 text-[var(--status-review-icon)]" />
                    <span>Unverified address</span>
                  </span>
                )}
              </div>
            </div>
            <div className="sm:col-span-2 pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-xs font-medium text-[var(--ink-muted)]">Account reference (technical UID)</span>
                <p className="text-xs font-mono text-[var(--ink-muted)] mt-0.5 truncate max-w-xs sm:max-w-md">
                  {user?.uid ?? "—"}
                </p>
              </div>
              {user?.uid && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(user.uid);
                      setCopiedUid(true);
                      setTimeout(() => setCopiedUid(false), 1800);
                    } catch {}
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-light)] bg-[var(--surface-1)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-2)] transition-colors"
                >
                  {copiedUid ? <Check className="w-3 h-3 text-[var(--status-safe-icon)]" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedUid ? "Copied" : "Copy UID"}</span>
                </button>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <span className="text-xs text-[var(--ink-muted)]">End this device&apos;s active session</span>
            <button
              type="button"
              onClick={() => void logout().then(() => router.replace("/"))}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-light)] bg-[var(--surface-1)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-2)] transition-colors"
            >
              <LogOut className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3. Application & PWA */}
      <section className="space-y-3" aria-labelledby="app-heading">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2">
          <Smartphone className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
          <h2 id="app-heading" className="text-sm font-semibold text-[var(--ink-primary)]">
            Application &amp; offline support
          </h2>
        </div>

        <InstallCard />

        <div className="glass-card p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[var(--ink-muted)]">Web client runtime</span>
            <span className="font-mono text-[var(--ink-primary)] font-medium">App Hosting</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[var(--ink-muted)]">Offline service worker</span>
            <span className="inline-flex items-center gap-1.5 text-[var(--status-verified-text)] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-verified-icon)]" />
              <span>Static shell cache active</span>
            </span>
          </div>
        </div>
      </section>

      {/* 4. Security Credentials */}
      <section className="space-y-3" aria-labelledby="sec-heading">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2">
          <Lock className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
          <h2 id="sec-heading" className="text-sm font-semibold text-[var(--ink-primary)]">
            Security &amp; access
          </h2>
        </div>

        <div className="glass-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Password change</h3>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                Send a secure reset link to your registered email address.
              </p>
            </div>
            {resetSent ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--status-verified-text)] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--status-verified-icon)]" />
                <span>Reset email sent</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={resetBusy}
                onClick={handlePasswordReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-light)] bg-[var(--surface-1)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-2)] disabled:opacity-50 transition-colors"
              >
                {resetBusy && <RotateCw className="w-3 h-3 animate-spin" />}
                <span>Send password reset</span>
              </button>
            )}
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] text-xs text-[var(--ink-secondary)] leading-relaxed">
            <span className="font-semibold text-[var(--ink-primary)] block mb-1">
              Multi-factor &amp; session security
            </span>
            <span>
              Authentication is managed through Firebase Authentication using Google OAuth or verified email credentials.
            </span>
          </div>
        </div>
      </section>

      {/* 5. Privacy & Data Governance */}
      <section className="space-y-3" aria-labelledby="data-heading">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2">
          <Database className="w-4 h-4 text-[var(--brand-ink)]" aria-hidden="true" />
          <h2 id="data-heading" className="text-sm font-semibold text-[var(--ink-primary)]">
            Privacy &amp; data governance
          </h2>
        </div>

        <div className="glass-card p-5 sm:p-6 space-y-4 text-xs sm:text-sm leading-relaxed text-[var(--ink-secondary)]">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-[var(--ink-primary)]">Storage region:</strong> Saved URLs and generated reports are stored encrypted in Google Cloud Firestore (<code className="font-mono text-xs bg-[var(--surface-2)] px-1.5 py-0.5 rounded">asia-southeast1</code>).
            </li>
            <li>
              <strong className="text-[var(--ink-primary)]">Automatic message purging:</strong> Raw recruiter message text is removed from Firestore as soon as processing completes; only the character count and hash fingerprint remain.
            </li>
            <li>
              <strong className="text-[var(--ink-primary)]">AI research boundary:</strong> Public links and sanitized job details are researched with Google Gemini or OpenAI. Never submit banking credentials, OTPs, or IDs.
            </li>
            <li>
              <strong className="text-[var(--ink-primary)]">Cache isolation:</strong> Identical public checks within the cache window may reuse verified registry lookups from Redis while saving an isolated private report to your account.
            </li>
            <li>
              <strong className="text-[var(--ink-primary)]">Operational diagnostics:</strong> Authorized administrators can inspect anonymized telemetry and submitted URLs to maintain uptime and investigate failed inspections.
            </li>
          </ul>

          <p className="pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--ink-muted)] flex items-center gap-3">
            <a className="text-[var(--brand-ink)] hover:underline inline-flex items-center gap-1" href="/privacy">
              <span>Privacy notice</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <span>·</span>
            <a className="text-[var(--brand-ink)] hover:underline inline-flex items-center gap-1" href="/terms">
              <span>Terms of service</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </p>
        </div>
      </section>

      {/* 6. Danger Zone */}
      <section className="space-y-3" aria-labelledby="danger-heading">
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2">
          <Shield className="w-4 h-4 text-[var(--status-risk-text)]" aria-hidden="true" />
          <h2 id="danger-heading" className="text-sm font-semibold text-[var(--status-risk-text)]">
            Danger zone
          </h2>
        </div>

        <div className="rounded-2xl border border-[var(--status-risk-border)] bg-[var(--surface-0)] p-5 sm:p-6 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Delete your account</h3>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed mt-0.5">
              Permanently deletes your profile, authentication identity, and every saved inspection report. This action cannot be undone.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] px-4 py-2 text-xs font-semibold text-[var(--status-risk-text)] hover:opacity-90 transition-opacity"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete my account</span>
          </button>
        </div>
      </section>

      {/* Deletion Confirmation Modal */}
      <ConfirmDialog
        open={confirmingDelete}
        title="Permanently delete your account?"
        description="This will permanently delete your authentication identity and all saved inspection reports from Firestore. You will be signed out immediately. This cannot be undone."
        confirmLabel="Yes, delete everything"
        cancelLabel="Cancel"
        isDestructive
        busy={busy}
        onConfirm={deleteAccount}
        onCancel={() => !busy && setConfirmingDelete(false)}
      />
    </div>
  );
}
