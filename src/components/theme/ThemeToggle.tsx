"use client";

import React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemePreference } from "./ThemeProvider";

const OPTIONS: { id: ThemePreference; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "Auto", icon: Monitor },
];

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { preference, setPreference } = useTheme();

  return (
    <div
      role="group"
      aria-label="Theme preference"
      data-testid="theme-toggle"
      className={`rounded-full border border-[var(--border-light)] bg-[var(--surface-1)]/85 p-0.5 ${
        compact ? "inline-flex items-center gap-0.5" : "grid grid-cols-3 w-full gap-0.5"
      }`}
    >
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = preference === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            aria-label={`Theme: ${opt.id === "system" ? "System" : opt.label}`}
            title={opt.id === "system" ? "Match system theme" : `Use ${opt.label.toLowerCase()} theme`}
            onClick={() => setPreference(opt.id)}
            className={`inline-flex items-center justify-center rounded-full transition-all focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)] active:scale-95 ${
              compact
                ? "px-2 py-1 text-xs min-h-[28px] gap-1"
                : "px-2 py-1.5 text-[11px] font-medium min-h-[30px] gap-1 min-w-0"
            } ${
              active
                ? "bg-[var(--surface-0)] text-[var(--ink-primary)] ring-1 ring-[var(--border-medium)] dark:bg-[var(--surface-2)] dark:text-white shadow-2xs font-semibold"
                : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
            {!compact && <span>{opt.id === "system" ? "System" : opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
