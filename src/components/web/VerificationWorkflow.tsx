"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight, ExternalLink, FileText, Globe, Link2, MessageSquare, Search, Shield } from "lucide-react";
import Link from "next/link";
import { Reveal } from "./Reveal";
import { FluidText } from "./FluidText";
import { InternyraMark } from "@/components/brand/InternyraMark";

/* ------------------------------------------------------------------ */
/*  Stage data                                                         */
/* ------------------------------------------------------------------ */

const STAGES = [
  {
    num: "01",
    label: "Submission received",
    title: "The opportunity enters the investigation.",
    body: "You paste an internship URL or recruiter message. Internyra saves your request privately and begins local analysis immediately.",
    icon: Link2,
    visual: "intake",
  },
  {
    num: "02",
    label: "Structural examination",
    title: "The destination is examined.",
    body: "The link is checked character by character for Cyrillic homoglyphs, URL shorteners, non-standard ports, and multi-hop redirect chains — before the destination page is ever opened.",
    icon: Search,
    visual: "url",
  },
  {
    num: "03",
    label: "Message & payment analysis",
    title: "The language is examined.",
    body: "Message text is examined for fee requests, deposit demands, pressure deadlines, and hiring that happens only over personal chat channels.",
    icon: MessageSquare,
    visual: "language",
  },
  {
    num: "04",
    label: "Public-source research",
    title: "Independent records are investigated.",
    body: "An AI research workflow investigates public company records, corporate filings, and employer listings. Every fact must be backed by a retrieved source and direct quote.",
    icon: Globe,
    visual: "research",
  },
  {
    num: "05",
    label: "Evidence brief delivered",
    title: "The findings become a report.",
    body: "Verified facts, sender claims, contradictions, inferences, and unestablished areas — all separated clearly. Sources are cited. Limitations are stated honestly.",
    icon: FileText,
    visual: "report",
  },
] as const;

type StageVisual = (typeof STAGES)[number]["visual"];

/* ------------------------------------------------------------------ */
/*  Stage visual panels (left side)                                    */
/* ------------------------------------------------------------------ */

function StageVisualIntake({ active }: { active: boolean }) {
  return (
    <div className={`absolute inset-0 flex flex-col justify-end p-8 transition-opacity duration-500 ${active ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
      <div className="space-y-3">
        <div className="rounded-xl border border-[var(--brand-bright)]/30 bg-[var(--surface-0)]/90 dark:bg-[var(--surface-0)]/80 backdrop-blur-sm p-5 shadow-lg">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 rounded-full bg-[var(--status-safe-dot)] animate-pulse" />
            <span className="text-[11px] font-medium tracking-[0.1em] uppercase text-[var(--ink-muted)]">New submission</span>
          </div>
          <div className="rounded-lg bg-[var(--canvas-subtle)] px-4 py-3 font-mono text-sm text-[var(--ink-secondary)] border border-[var(--border-light)] truncate">
            https://example.test/internship/sample-listing...
          </div>
          <div className="mt-3 flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-blue)] px-3 py-1 text-xs font-medium text-[var(--brand-ink)]">
              <Link2 className="w-3 h-3" />URL submission
            </span>
            <span className="text-xs text-[var(--ink-muted)]">Classified as internship listing</span>
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border-light)] bg-[var(--surface-0)]/70 dark:bg-[var(--surface-0)]/60 backdrop-blur-sm px-4 py-2.5 flex items-center gap-2">
          <Shield className="w-3.5 h-3.5 text-[var(--brand-ink)]" />
          <span className="text-xs text-[var(--ink-secondary)]">Saved privately — analysis begins</span>
        </div>
        <SampleDataNotice />
      </div>
    </div>
  );
}

function StageVisualUrl({ active }: { active: boolean }) {
  return (
    <div className={`absolute inset-0 flex flex-col justify-center p-8 transition-opacity duration-500 ${active ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
      <div className="space-y-3">
        <p className="text-[11px] font-medium tracking-[0.1em] uppercase text-[var(--ink-muted)] mb-4">Redirect chain analysis</p>
        {[
          { label: "Submitted", url: "short.test/sample-link", status: "shortener" },
          { label: "Redirect 1", url: "tracker.example.test/r/demo", status: "tracking" },
          { label: "Redirect 2", url: "example.test/internship/apply", status: "destination" },
        ].map((hop, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="flex flex-col items-center shrink-0 mt-1">
              <div className={`w-2.5 h-2.5 rounded-full border-2 ${
                hop.status === "shortener" ? "border-[var(--status-caution-icon)] bg-[var(--status-caution-bg)]" :
                hop.status === "tracking" ? "border-[var(--status-review-dot)] bg-[var(--status-review-bg)]" :
                "border-[var(--status-safe-dot)] bg-[var(--status-safe-bg)]"
              }`} />
              {i < 2 && <div className="w-px h-6 bg-[var(--border-medium)] mt-1" />}
            </div>
            <div className="rounded-lg border border-[var(--border-light)] bg-[var(--surface-0)]/90 dark:bg-[var(--surface-0)]/80 backdrop-blur-sm px-4 py-2.5 flex-1 min-w-0">
              <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">{hop.label}</span>
              <p className="font-mono text-sm text-[var(--ink-primary)] truncate mt-0.5">{hop.url}</p>
              <span className={`inline-block mt-1 text-[10px] font-medium uppercase tracking-wider ${
                hop.status === "shortener" ? "text-[var(--status-caution-text)]" :
                hop.status === "tracking" ? "text-[var(--status-review-text)]" :
                "text-[var(--status-safe-text)]"
              }`}>{hop.status === "shortener" ? "URL shortener detected" : hop.status === "tracking" ? "Tracking redirect" : "Final destination"}</span>
            </div>
          </div>
        ))}
        <div className="mt-2 rounded-lg border border-[var(--border-light)] bg-[var(--surface-0)]/70 dark:bg-[var(--surface-0)]/60 backdrop-blur-sm px-4 py-2.5">
          <div className="flex items-center gap-2">
            <ExternalLink className="w-3.5 h-3.5 text-[var(--brand-ink)]" />
            <span className="text-xs text-[var(--ink-secondary)]">2 redirects before destination — domain age and structure examined</span>
          </div>
        </div>
        <SampleDataNotice />
      </div>
    </div>
  );
}

function StageVisualLanguage({ active }: { active: boolean }) {
  return (
    <div className={`absolute inset-0 flex flex-col justify-center p-8 transition-opacity duration-500 ${active ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
      <div className="space-y-3">
        <p className="text-[11px] font-medium tracking-[0.1em] uppercase text-[var(--ink-muted)] mb-4">Message analysis</p>
        <div className="rounded-xl border border-[var(--border-light)] bg-[var(--surface-0)]/90 dark:bg-[var(--surface-0)]/80 backdrop-blur-sm p-5">
          <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
            <span className="text-[var(--ink-primary)]">&ldquo;Congratulations! You&apos;ve been selected for our </span>
            <span className="underline decoration-wavy decoration-[var(--status-caution-icon)] underline-offset-4 text-[var(--ink-primary)]">exclusive internship program</span>
            <span className="text-[var(--ink-primary)]">. To secure your spot, please </span>
            <span className="bg-[var(--status-risk-bg)] text-[var(--status-risk-text)] px-1 rounded">pay the registration fee of $299</span>
            <span className="text-[var(--ink-primary)]"> within </span>
            <span className="bg-[var(--status-caution-bg)] text-[var(--status-caution-text)] px-1 rounded">48 hours</span>
            <span className="text-[var(--ink-primary)]">.&rdquo;</span>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              { label: "Payment request", color: "text-[var(--status-risk-text)] bg-[var(--status-risk-bg)]" },
              { label: "Artificial urgency", color: "text-[var(--status-caution-text)] bg-[var(--status-caution-bg)]" },
              { label: "Vague exclusivity", color: "text-[var(--status-review-text)] bg-[var(--status-review-bg)]" },
            ].map((flag) => (
              <span key={flag.label} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${flag.color}`}>
                {flag.label}
              </span>
            ))}
          </div>
        </div>
        <SampleDataNotice />
      </div>
    </div>
  );
}

function StageVisualResearch({ active }: { active: boolean }) {
  return (
    <div className={`absolute inset-0 flex flex-col justify-center p-8 transition-opacity duration-500 ${active ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
      <div className="space-y-3">
        <p className="text-[11px] font-medium tracking-[0.1em] uppercase text-[var(--ink-muted)] mb-4">Source investigation</p>
        {[
          { source: "Official company website", status: "verified", detail: "Source checked" },
          { source: "Corporate registry records", status: "verified", detail: "Source checked" },
          { source: "Employer review platforms", status: "partial", detail: "Limited coverage" },
          { source: "Public discussion forums", status: "caution", detail: "Flagged for review" },
        ].map((item, i) => (
          <div key={i} className="rounded-lg border border-[var(--border-light)] bg-[var(--surface-0)]/90 dark:bg-[var(--surface-0)]/80 backdrop-blur-sm px-4 py-3 flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full shrink-0 ${
              item.status === "verified" ? "bg-[var(--status-safe-dot)]" :
              item.status === "partial" ? "bg-[var(--brand-accent)]" :
              "bg-[var(--status-caution-icon)]"
            }`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[var(--ink-primary)]">{item.source}</p>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">{item.detail}</p>
            </div>
            <span className={`text-[10px] font-medium uppercase tracking-wider shrink-0 ${
              item.status === "verified" ? "text-[var(--status-safe-text)]" :
              item.status === "partial" ? "text-[var(--brand-ink)]" :
              "text-[var(--status-caution-text)]"
            }`}>{item.status}</span>
          </div>
        ))}
        <SampleDataNotice />
      </div>
    </div>
  );
}

function StageVisualReport({ active }: { active: boolean }) {
  return (
    <div className={`absolute inset-0 flex flex-col justify-end p-8 transition-opacity duration-500 ${active ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
      <div className="rounded-xl border border-[var(--border-light)] bg-[var(--surface-0)]/95 dark:bg-[var(--surface-0)]/90 backdrop-blur-sm p-6 shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <InternyraMark size={20} state="static" className="text-[var(--brand-ink)]" />
          <span className="text-sm font-semibold text-[var(--ink-primary)]">Evidence Brief</span>
        </div>
        <div className="space-y-2">
          {[
            { label: "Verified facts", count: "—", dot: "bg-[var(--status-safe-dot)]" },
            { label: "Sender claims", count: "—", dot: "bg-[var(--ink-muted)]" },
            { label: "Contradictions", count: "—", dot: "bg-[var(--status-risk-dot)]" },
            { label: "Caution signals", count: "—", dot: "bg-[var(--status-caution-icon)]" },
            { label: "Unestablished", count: "—", dot: "bg-[var(--brand-accent)]" },
          ].map((row) => (
            <div key={row.label} className="flex items-center gap-2.5 py-1.5 border-b border-[var(--border-subtle)] last:border-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${row.dot}`} />
              <span className="text-sm text-[var(--ink-secondary)] flex-1">{row.label}</span>
              <span className="text-sm font-semibold text-[var(--ink-primary)] tabular-nums">{row.count}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-3 border-t border-[var(--border-light)] flex items-center gap-2">
          <FileText className="w-3.5 h-3.5 text-[var(--brand-ink)]" />
          <span className="text-xs text-[var(--ink-muted)]">Sources cited · Limitations stated</span>
        </div>
      </div>
      <SampleDataNotice />
    </div>
  );
}

function SampleDataNotice() {
  return (
    <p className="text-[11px] text-[var(--ink-muted)] italic px-1">
      Illustrative interface — sample data only
    </p>
  );
}

const VISUAL_COMPONENTS: Record<StageVisual, React.FC<{ active: boolean }>> = {
  intake: StageVisualIntake,
  url: StageVisualUrl,
  language: StageVisualLanguage,
  research: StageVisualResearch,
  report: StageVisualReport,
};

/* ------------------------------------------------------------------ */
/*  Desktop: scroll-driven pinned layout                               */
/* ------------------------------------------------------------------ */

function DesktopWorkflow() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const stageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  const setStageRef = useCallback((el: HTMLDivElement | null, i: number) => {
    stageRefs.current[i] = el;
  }, []);

  useEffect(() => {
    const els = stageRefs.current.filter(Boolean) as HTMLDivElement[];
    if (els.length === 0) return;

    const update = () => {
      const viewportCenter = window.innerHeight * 0.45;
      let closest = 0;
      let closestDist = Infinity;
      for (let i = 0; i < els.length; i++) {
        const rect = els[i].getBoundingClientRect();
        const elCenter = rect.top + rect.height / 2;
        const dist = Math.abs(elCenter - viewportCenter);
        if (dist < closestDist) {
          closestDist = dist;
          closest = i;
        }
      }
      setActiveIdx(closest);
    };

    let raf = 0;
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={sectionRef} className="hidden lg:block">
      <div className="editorial-width">
        {/* Two-column layout: left is absolute (inherits full height from right column),
            right provides the natural scroll length. This guarantees the sticky stays
            pinned through all 5 stages. */}
        <div className="relative">
          {/* Left: absolutely positioned to fill parent height → sticky always has room */}
          <div className="absolute left-0 top-0 bottom-0" style={{ width: "55%" }}>
            <div className="sticky top-[88px]" style={{ height: "calc(100vh - 112px)" }}>
              <div className="relative h-full w-full overflow-hidden rounded-2xl border border-[var(--border-light)] bg-[var(--surface-0)]">
                <Image
                  src="/images/internyra/evidence-layer-detail.webp"
                  alt="Layered inspection strata under focused light."
                  fill
                  sizes="(min-width: 1024px) 55vw, 100vw"
                  className="object-cover object-center select-none"
                  style={{ filter: "contrast(1.04) brightness(0.35) saturate(0.6)" }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[var(--canvas)]/95 via-[var(--canvas)]/60 to-[var(--canvas)]/30 dark:from-[#0D0E12]/95 dark:via-[#0D0E12]/60 dark:to-[#0D0E12]/30" />

                {STAGES.map((stage, i) => {
                  const Visual = VISUAL_COMPONENTS[stage.visual];
                  return <Visual key={stage.num} active={i === activeIdx} />;
                })}

                <div className="absolute top-6 left-6 right-6 flex items-start justify-between z-10">
                  <div>
                    <p className="text-[10px] font-medium tracking-[0.14em] uppercase text-[var(--brand-ink)]">
                      Investigation stage
                    </p>
                    <p className="mt-1 text-3xl font-bold text-[var(--ink-primary)] tabular-nums">
                      {STAGES[activeIdx].num}
                      <span className="text-base font-normal text-[var(--ink-muted)] ml-1">/ 05</span>
                    </p>
                  </div>
                  <InternyraMark
                    size={24}
                    state={activeIdx >= 1 && activeIdx <= 3 ? "scanning" : "static"}
                    className="text-[var(--brand-ink)] mt-1"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: normal flow — provides the section's natural height */}
          <div style={{ marginLeft: "58%" }}>
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute left-0 top-0 bottom-0 w-px bg-[var(--border-light)]"
              >
                <div
                  className="w-full bg-[var(--brand-bright)] origin-top transition-transform duration-300 ease-out"
                  style={{ height: "100%", transform: `scaleY(${(activeIdx + 1) / STAGES.length})` }}
                />
              </div>

              <div className="space-y-0">
                {STAGES.map((stage, i) => {
                  const isActive = i === activeIdx;
                  const isPast = i < activeIdx;
                  const Icon = stage.icon;

                  return (
                    <div
                      key={stage.num}
                      ref={(el) => setStageRef(el, i)}
                      data-stage-idx={i}
                      className="pl-8 relative"
                      style={{ minHeight: "50vh", paddingTop: i === 0 ? "88px" : "0" }}
                    >
                      {/* Dot on the progress line */}
                      <div className={`absolute left-0 -translate-x-[calc(50%-0.5px)] w-3 h-3 rounded-full border-2 transition-colors duration-300 ${
                        isActive ? "border-[var(--brand-bright)] bg-[var(--brand-bright)]" :
                        isPast ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/40" :
                        "border-[var(--border-medium)] bg-[var(--canvas)]"
                      }`} style={{ top: i === 0 ? "88px" : "0" }} />

                      <div className={`transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${isActive ? "translate-x-1" : "translate-x-0"}`}>
                        <div className="flex items-center gap-3 mb-2">
                          <Icon className={`w-4 h-4 transition-colors duration-300 ${isActive ? "text-[var(--brand-ink)]" : "text-[var(--ink-secondary)]"}`} />
                          <span className={`text-[11px] font-medium tracking-[0.14em] uppercase tabular-nums transition-colors duration-300 ${isActive ? "text-[var(--brand-ink)]" : "text-[var(--ink-secondary)]"}`}>
                            Stage {stage.num} — {stage.label}
                          </span>
                        </div>

                        <h3 className={`text-xl xl:text-2xl font-semibold tracking-tight transition-colors duration-300 ${
                          isActive ? "text-[var(--ink-primary)]" : "text-[var(--ink-secondary)]"
                        }`} style={{ fontFamily: "var(--font-display), sans-serif" }}>
                          {stage.title}
                        </h3>

                        <p className={`mt-2.5 text-[15px] leading-relaxed max-w-md transition-colors duration-300 ${
                          isActive ? "text-[var(--ink-secondary)]" : "text-[var(--ink-muted)]"
                        }`}>
                          {stage.body}
                        </p>

                        <div className={`mt-4 h-px transition-all duration-500 ${
                          isActive ? "w-16 bg-[var(--brand-bright)]" : "w-8 bg-[var(--border-light)]"
                        }`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Mobile: clean vertical sequence                                    */
/* ------------------------------------------------------------------ */

function MobileWorkflow() {
  return (
    <div className="editorial-width lg:hidden">
      <div className="relative">
        {/* Vertical line */}
        <div aria-hidden="true" className="absolute left-5 top-0 bottom-0 w-px bg-[var(--border-light)]" />

        <div className="space-y-10">
          {STAGES.map((stage, i) => {
            const Icon = stage.icon;
            return (
              <Reveal key={stage.num} delay={i * 60} className="relative pl-12">
                {/* Numbered dot */}
                <div className="absolute left-0 top-0.5 w-10 h-10 rounded-full border-2 border-[var(--brand-primary)] bg-[var(--canvas)] flex items-center justify-center">
                  <span className="text-sm font-bold text-[var(--brand-ink)] tabular-nums">{stage.num}</span>
                </div>

                <div className="flex items-center gap-2 mb-1.5">
                  <Icon className="w-3.5 h-3.5 text-[var(--brand-ink)]" />
                  <span className="text-[10px] font-medium tracking-[0.14em] uppercase text-[var(--ink-muted)]">
                    {stage.label}
                  </span>
                </div>

                <h3 className="text-lg font-semibold text-[var(--ink-primary)] tracking-tight" style={{ fontFamily: "var(--font-display), sans-serif" }}>
                  {stage.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {stage.body}
                </p>
              </Reveal>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Exported section                                                   */
/* ------------------------------------------------------------------ */

export function VerificationWorkflow() {
  return (
    <section
      id="workflow"
      className="scroll-mt-28 relative bg-[var(--canvas)]"
    >
      {/* Section header — expansive horizontal layout + liquid water-flow typography */}
      <div className="editorial-width pt-[clamp(72px,9vw,120px)] pb-10 lg:pb-12">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end pb-8 border-b border-[var(--border-light)]">
          <div className="lg:col-span-8">
            <Reveal variant="blur-in">
              <p className="eyebrow flex items-center gap-2">
                <InternyraMark size={14} state="static" className="text-[var(--brand-ink)]" />
                <span>Investigation pipeline</span>
              </p>
            </Reveal>
            <FluidText
              as="h2"
              baseDelay={40}
              wordStepMs={48}
              className="display mt-4 text-[clamp(2rem,3.6vw,3.15rem)] !leading-[1.06] text-[var(--ink-primary)] lg:max-w-[26ch]"
              segments={[
                { text: "Five stages from submission" },
                { text: "to evidence brief.", accent: true, sheen: true },
              ]}
            />
          </div>
          <Reveal variant="blur-in" delay={180} className="lg:col-span-4 lg:pb-1">
            <p className="text-[15px] leading-relaxed text-[var(--ink-secondary)]">
              No synthetic trust scores. Each stage produces specific, source-backed evidence that you can verify independently.
            </p>
          </Reveal>
        </div>

        {/* Horizontal 5-stage liquid stream ribbon */}
        <div className="mt-6 hidden lg:grid grid-cols-5 gap-3">
          {STAGES.map((stage, idx) => (
            <Reveal
              key={stage.num}
              variant="blur-in"
              delay={70 + idx * 65}
              className="group relative rounded-xl border border-[var(--border-light)] bg-[var(--surface-1)]/75 backdrop-blur-md px-4 py-3 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[var(--brand-primary)]/40"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[var(--brand-ink)] tabular-nums shrink-0">
                  {stage.num}
                </span>
                <span className="relative h-px flex-1 overflow-hidden bg-[var(--border-light)]">
                  <span
                    className="water-stream-bar absolute inset-y-0 left-0 w-1/2"
                    style={{ animationDelay: `${idx * 450}ms` }}
                  />
                </span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-[var(--ink-primary)] truncate">
                {stage.label}
              </p>
            </Reveal>
          ))}
        </div>
      </div>

      <DesktopWorkflow />
      <MobileWorkflow />

      {/* Scope notice */}
      <div className="editorial-width py-[clamp(48px,6vw,80px)]">
        <Reveal className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-8 border-t border-[var(--border-light)]">
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] max-w-xl leading-relaxed">
            Internyra is investigative support, not official accreditation. Areas that could not be checked are listed honestly.
          </p>
          <Link
            href="/app/verify"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--brand-primary)] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[var(--brand-hover)] transition-colors shrink-0 active:scale-[0.98]"
          >
            <span>Start an inspection</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
