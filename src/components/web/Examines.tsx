import React from "react";
import { Reveal } from "./Reveal";
import { IMAGES } from "@/lib/media";

const SIGNALS = [
  {
    title: "The link",
    lead: "Domain structure, redirects, and lookalike characters examined before the page is ever opened.",
    visual: (
      <div className="rounded-xl bg-[#0B1C2C] border border-white/10 p-5 text-white">
        <p className="font-mono leading-tight tracking-tight" aria-label="Example URL with Cyrillic homoglyph">
          <span className="block text-xs text-white/50">https://</span>
          <span className="mt-0.5 block text-xl sm:text-2xl">
            jobs.n<mark className="rounded bg-[#B2745F] px-1 text-white">о</mark>rthwind
          </span>
          <span className="block text-sm text-white/50">.example/internship</span>
        </p>
        <p className="mt-3 text-xs text-[#7A95A8] leading-relaxed">
          Cyrillic <span className="font-mono text-white/80">о</span> mixed into a Latin hostname.
        </p>
      </div>
    ),
  },
  {
    title: "The message",
    lead: "Fee demands, pressure deadlines, and unverified personal channels flagged locally.",
    visual: (
      <div className="rounded-xl border border-[var(--border-light)] bg-[var(--surface-1)] p-5 text-sm leading-relaxed text-[var(--ink-primary)]">
        Congratulations! To reserve your laptop, please{" "}
        <mark className="rounded bg-[var(--status-review-bg)] border border-[var(--status-review-border)] px-1.5 py-0.5 text-[var(--status-review-text)] font-medium">
          deposit $120 via UPI within 24 hours
        </mark>
        .
        <span className="mt-3 block text-xs text-[var(--ink-muted)]">Illustrative pattern only.</span>
      </div>
    ),
  },
  {
    title: "The details",
    lead: "Public corporate records cross-referenced. Only source-backed facts are reported as verified.",
  },
];

export function Examines() {
  return (
    <section
      id="examines"
      className="scroll-mt-28 bg-[var(--surface-0)] section-pad border-t border-[var(--border-subtle)]"
    >
      <div className="editorial-width">
        {/* Asymmetric editorial layout: dominant image left, signal ledger right */}
        <div className="grid gap-14 lg:grid-cols-12 lg:items-start">
          {/* Dominant editorial photograph */}
          <Reveal
            variant="mask-reveal"
            className="group relative overflow-hidden rounded-2xl bg-[var(--surface-blue)] lg:col-span-5 lg:sticky lg:top-28"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={IMAGES.desk.src}
              srcSet={`${IMAGES.desk.small} 640w, ${IMAGES.desk.src} 1264w`}
              sizes="(min-width: 1024px) 42vw, 100vw"
              width={IMAGES.desk.width}
              height={IMAGES.desk.height}
              alt={IMAGES.desk.alt}
              loading="lazy"
              className="aspect-[4/5] w-full object-cover transition-transform duration-[1200ms] ease-[var(--ease-out)] group-hover:scale-[1.02]"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070F1A]/85 via-[#070F1A]/40 to-transparent p-7 pt-20 text-white">
              <p className="text-[11px] font-medium tracking-[0.08em] uppercase text-[#8DBDD6]">
                What gets examined
              </p>
              <h2 className="display mt-2 text-2xl sm:text-3xl !text-white !leading-[1.1]">
                Three signals, before you share anything.
              </h2>
            </div>
          </Reveal>

          {/* Signal ledger */}
          <div className="lg:col-span-7 space-y-0">
            {SIGNALS.map((signal, idx) => (
              <Reveal
                key={signal.title}
                delay={idx * 70}
                className={`py-10 ${idx > 0 ? "border-t border-[var(--border-light)]" : ""}`}
              >
                <div className="grid gap-6 sm:grid-cols-[1fr_minmax(240px,1fr)] sm:items-start">
                  <div className="space-y-3">
                    <span className="text-xs font-medium text-[var(--ink-muted)]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <h3 className="display-alt text-2xl sm:text-3xl text-[var(--ink-primary)]">
                      {signal.title}
                    </h3>
                    <p className="text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                      {signal.lead}
                    </p>
                  </div>
                  {signal.visual && <div className="mt-1 sm:mt-0">{signal.visual}</div>}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
