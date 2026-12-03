"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  LogOut,
  Trash2,
  Shield,
  Lock,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  ExternalLink,
  SunMoon,
} from "lucide-react";
import { useAuth } from "@/lib/firebase/auth-context";
import { InstallCard } from "@/components/pwa/InstallCard";
import { useApi } from "@/lib/inspections-client";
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
  const [error, setError] = useState<string | null>(null);

  const isEmailVerified = user?.emailVerified;

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setResetBusy(true);
    setError(null);
    const r = await resetPassword(user.email);
    setResetBusy(false);
    if (r.ok) setResetSent(true);
    else setError(r.code === "RATE_LIMITED" ? "Too many attempts. Please wait." : "Could not send reset email.");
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
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in pb-12 pt-2">
      <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">Settings</h1>

      {error && (
        <div role="alert" className="rounded-xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] p-3 text-sm text-[var(--status-risk-text)]">
          {error}
        </div>
      )}

      {/* Theme */}
      <section className="glass-card p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SunMoon className="w-5 h-5 text-[var(--brand-ink)]" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Appearance</h2>
              <p className="text-xs text-[var(--ink-muted)]">Light, dark, or system</p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </section>

      {/* Account */}
      <section className="glass-card divide-y divide-[var(--border-subtle)]">
        <div className="p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Account</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] font-medium text-[var(--ink-muted)] uppercase tracking-wider">Email</p>
              <p className="text-sm font-medium text-[var(--ink-primary)] mt-0.5 truncate" data-testid="account-email">
                {user?.email ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[var(--ink-muted)] uppercase tracking-wider">Status</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                {isEmailVerified ? (
                  <span className="inline-flex items-center gap-1 text-sm text-[var(--status-verified-text)] font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-sm text-[var(--status-review-text)] font-medium">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Unverified
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="p-5 flex items-center justify-between">
          <span className="text-xs text-[var(--ink-muted)]">End session</span>
          <button
            type="button"
            onClick={() => void logout().then(() => router.replace("/"))}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-light)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-2)] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </section>

      {/* Install */}
      <InstallCard />

      {/* Security */}
      <section className="glass-card p-5 space-y-4">
        <div className="flex items-center gap-3">
          <Lock className="w-5 h-5 text-[var(--brand-ink)]" />
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Security</h2>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[var(--ink-primary)]">Password</p>
            <p className="text-xs text-[var(--ink-muted)]">Send a reset link to your email</p>
          </div>
          {resetSent ? (
            <span className="inline-flex items-center gap-1 text-xs text-[var(--status-verified-text)] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" /> Sent
            </span>
          ) : (
            <button
              type="button"
              disabled={resetBusy}
              onClick={handlePasswordReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-light)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-2)] disabled:opacity-50 transition-colors"
            >
              {resetBusy && <RotateCw className="w-3 h-3 animate-spin" />}
              Reset password
            </button>
          )}
        </div>
      </section>

      {/* Privacy */}
      <section className="glass-card p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Privacy</h2>
        <ul className="text-xs text-[var(--ink-secondary)] space-y-1.5 leading-relaxed">
          <li>Messages are discarded after analysis — only report summaries are stored.</li>
          <li>Data stored encrypted in Google Cloud (asia-southeast1).</li>
          <li>Never submit banking credentials, OTPs, or personal IDs.</li>
        </ul>
        <div className="flex items-center gap-4 pt-2 border-t border-[var(--border-subtle)] text-xs">
          <a className="text-[var(--brand-ink)] hover:underline inline-flex items-center gap-1" href="/privacy">
            Privacy <ExternalLink className="w-3 h-3" />
          </a>
          <a className="text-[var(--brand-ink)] hover:underline inline-flex items-center gap-1" href="/terms">
            Terms <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </section>

      {/* Danger */}
      <section className="rounded-xl border border-[var(--status-risk-border)] bg-[var(--surface-0)] p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-[var(--status-risk-text)]" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Delete account</h2>
              <p className="text-xs text-[var(--ink-muted)]">Permanently remove all data</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--status-risk-text)] hover:opacity-90 transition-opacity"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete your account?"
        description="This permanently deletes your profile and all saved reports. This cannot be undone."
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
