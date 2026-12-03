"use client";

import React from "react";
import { Reveal } from "./Reveal";

const CATEGORIES = [
  {
    label: "Verified fact",
    color: "bg-[var(--status-safe-dot)]",
    rule: "Corroborated by a retrieved public source and exact quote.",
  },
  {
    label: "Sender claim",
    color: "bg-[var(--ink-muted)]",
    rule: "Assertions from the outreach that have not been independently corroborated.",
  },
  {
    label: "Contradiction",
    color: "bg-[var(--status-risk-dot)]",
    rule: "Direct mismatch between what the sender promises and official public records.",
  },
  {
    label: "System inference",
    color: "bg-[var(--status-caution-dot)]",
    rule: "Reasoned observation from redirect structure, channel type, or missing identity.",
  },
  {
    label: "Unestablished",
    color: "bg-[var(--brand-accent)]",
    rule: "Could not be answered due to login walls, timeouts, or absent filings.",
  },
] as const;

export function ClaimSeparationBand() {
  return (
    <section className="bg-[#070F1A] section-pad-sm text-white overflow-hidden">
      <div className="editorial-width">
        <Reveal variant="float-in">
          <p className="text-xs font-medium tracking-[0.08em] uppercase text-[#8DBDD6]">
            Evidence model
          </p>
          <h2 className="display mt-3 text-[clamp(1.75rem,3.5vw,2.75rem)] !text-[#F0F4F7] text-balance">
            Five categories.{" "}
            <span className="serif font-normal text-[#8DBDD6]">Never blended.</span>
          </h2>
          <p className="mt-3 max-w-lg text-sm sm:text-[15px] text-[#C0D0DC] leading-relaxed">
            Every investigation classifies information under strict evidence rules so you can weigh facts separately from assertions.
          </p>
        </Reveal>
      </div>

      {/* Horizontal category strip — scrollable on mobile, row on desktop */}
      <div className="mt-10 overflow-x-auto scrollbar-none">
        <div className="editorial-width">
          <div className="flex gap-4 lg:gap-0 lg:grid lg:grid-cols-5 min-w-max lg:min-w-0">
            {CATEGORIES.map((cat, idx) => (
              <Reveal
                key={cat.label}
                variant="blur-in"
                delay={idx * 60}
                className={`flex-shrink-0 w-[260px] lg:w-auto px-5 py-6 ${
                  idx > 0 ? "lg:border-l lg:border-white/10" : ""
                }`}
              >
                <div className="flex items-center gap-2.5 mb-3">
                  <span className={`w-2.5 h-2.5 rounded-full ${cat.color}`} aria-hidden="true" />
                  <span className="text-sm font-semibold text-white">{cat.label}</span>
                </div>
                <p className="text-xs sm:text-[13px] text-[#7A95A8] leading-relaxed">
                  {cat.rule}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
