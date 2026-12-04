"use client";

import { useOnline } from "@/lib/pwa/pwa-state";
import React, { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, RotateCw } from "lucide-react";
import { validateUrl } from "@/lib/engine/url";
import { MIN_TEXT_LENGTH } from "@/lib/engine/request";
import { saveDraft, type SubmissionDraft } from "@/lib/persistence/browser";
import type { VerificationRequest } from "@/types/verification";
import { BirdHeroMedia } from "@/components/web/BirdHeroMedia";
import { Reveal } from "@/components/web/Reveal";

import { HERO_BIRD_MEDIA } from "@/lib/media";
import { FluidText } from "@/components/web/FluidText";

interface HeroProps {
  onSubmit: (request: VerificationRequest) => void;
  isRunning: boolean;
  initialDraft: SubmissionDraft | null;
}

export function Hero({ onSubmit, isRunning, initialDraft }: HeroProps) {
  const online = useOnline();
  const [tabChoice, setTabChoice] = useState<"link" | "message" | null>(null);
  const [draftOverride, setDraftOverride] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const heroRef = useRef<HTMLElement>(null);

  const activeTab: "link" | "message" = tabChoice ?? (initialDraft?.kind === "message" ? "message" : "link");
  const inputValue = draftOverride ?? (initialDraft?.kind === "message" ? initialDraft.text : initialDraft?.url) ?? "";

  // Mouse spotlight tracking
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
    el.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
  }, []);

  const submit = (value: string, kind: "link" | "message") => {
    const trimmed = value.trim();
    if (kind === "link") {
      const v = validateUrl(trimmed);
      if (!v.ok) {
        setErrorMessage(v.message);
        return;
      }
    } else if (trimmed.length < MIN_TEXT_LENGTH) {
      setErrorMessage(`Please paste the recruiter message (at least ${MIN_TEXT_LENGTH} characters).`);
      return;
    }
    setErrorMessage("");
    saveDraft(kind === "link" ? { kind, url: trimmed } : { kind, text: trimmed });
    onSubmit(
      kind === "link"
        ? { kind, url: trimmed, origin: "GUEST_PREVIEW" }
        : { kind, text: trimmed, origin: "GUEST_PREVIEW" }
    );
  };

  const handleChange = (value: string) => {
    setDraftOverride(value);
    if (errorMessage) setErrorMessage("");
    saveDraft(activeTab === "link" ? { kind: "link", url: value } : { kind: "message", text: value });
  };

  const modeButton = (mode: "link" | "message", label: string) => (
    <button
      type="button"
      onClick={() => {
        setTabChoice(mode);
        setErrorMessage("");
      }}
      aria-pressed={activeTab === mode}
      className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
        activeTab === mode
          ? "bg-[var(--brand-primary)] text-white"
          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
      }`}
    >
      {label}
    </button>
  );

  return (
    <section
      ref={heroRef}
      onMouseMove={handleMouseMove}
      className="spotlight-container relative overflow-hidden bg-[var(--canvas)] pt-32 pb-14 sm:pt-36 sm:pb-20 lg:min-h-[720px] xl:min-h-[800px] lg:pt-40 lg:pb-24 flex flex-col justify-center"
    >
      {/* Radial glow orb — flowing ambient water-light behind hero content */}
      <div
        className="water-orb pointer-events-none absolute top-1/4 left-1/3 w-[800px] h-[800px] rounded-full opacity-40 dark:opacity-25 -z-0"
        style={{ background: "radial-gradient(circle at center, rgba(43, 96, 144, 0.08), transparent 65%)", filter: "blur(60px)" }}
        aria-hidden="true"
      />

      {/* Full-bleed wildlife film canvas */}
      <Reveal variant="reveal-scale" className="pointer-events-none select-none order-2 lg:order-none mx-4 sm:mx-6 mt-10 lg:mx-0 lg:mt-0 relative aspect-[3/4] sm:aspect-[16/10] max-h-[460px] rounded-3xl overflow-hidden lg:aspect-auto lg:max-h-none lg:rounded-none lg:absolute lg:inset-0 lg:z-0">
        <BirdHeroMedia
          media={HERO_BIRD_MEDIA}
          fullBleed
          focalClass="object-cover object-center lg:object-[74%_40%]"
          style={{ filter: "contrast(1.04) brightness(0.97)" }}
        />
        {/* Mobile dark overlay */}
        <div
          className="pointer-events-none hidden dark:block lg:dark:hidden absolute inset-0 bg-gradient-to-t from-[#141518]/70 via-transparent to-[#141518]/35"
          aria-hidden="true"
        />
        {/* Desktop light overlay — warm parchment fade */}
        <div
          className="hidden lg:block dark:hidden absolute inset-0"
          aria-hidden="true"
          style={{
            background:
              "linear-gradient(100deg, rgba(253,251,247,0.95) 0%, rgba(253,251,247,0.80) 36%, rgba(253,251,247,0.22) 62%, rgba(253,251,247,0.0) 100%), linear-gradient(180deg, rgba(253,251,247,0.40) 0%, transparent 22%, transparent 76%, rgba(253,251,247,0.94) 100%)",
          }}
        />
        {/* Desktop dark overlay — warm charcoal fade */}
        <div
          className="hidden lg:dark:block absolute inset-0"
          aria-hidden="true"
          style={{
            background:
              "linear-gradient(100deg, rgba(20,21,24,0.96) 0%, rgba(20,21,24,0.82) 40%, rgba(20,21,24,0.32) 70%, rgba(20,21,24,0.18) 100%), linear-gradient(180deg, rgba(20,21,24,0.52) 0%, transparent 24%, transparent 72%, rgba(20,21,24,0.96) 100%)",
          }}
        />
      </Reveal>

      {/* Hero Content — anchored slightly left for balanced editorial breath beside the bird */}
      <div className="relative z-10 order-1 lg:order-none mx-auto w-full max-w-[1520px] px-5 sm:px-8 lg:pl-10 lg:pr-12 xl:pl-14">
        <div className="max-w-xl lg:max-w-[550px]">
          <Reveal variant="blur-in" className="mb-8">
            <span className="eyebrow text-[var(--ink-muted)]">Evidence-based verification</span>
          </Reveal>

          <FluidText
            as="h1"
            baseDelay={60}
            wordStepMs={52}
            className="display text-[clamp(3rem,6.6vw,5.65rem)] text-balance text-[var(--ink-primary)]"
            style={{ lineHeight: 0.95 }}
            segments={[
              { text: "Look closer" },
              { text: "before", italic: true, accent: true, sheen: true },
              { text: "you leap." },
            ]}
          />

          <Reveal variant="float-in" delay={100} as="p" className="mt-7 max-w-md text-[15px] sm:text-[1.05rem] leading-[1.7] text-[var(--ink-secondary)]">
            Investigate the company, the offer, and the claims — before you apply, pay, or share personal information.
          </Reveal>

          <Reveal variant="float-in" delay={200} as="form" className="mt-9 max-w-[510px]"
            {...{ onSubmit: (e: React.FormEvent) => { e.preventDefault(); if (!isRunning) submit(inputValue, activeTab); }, noValidate: true }}
          >
            <div className="flex items-center gap-2 rounded-full glass-capsule p-1.5 pl-5 transition-all focus-within:ring-2 focus-within:ring-[var(--brand-primary)]/40">
              <input
                id="guest-input"
                type={activeTab === "link" ? "url" : "text"}
                inputMode={activeTab === "link" ? "url" : "text"}
                autoComplete="off"
                value={inputValue}
                onChange={(e) => handleChange(e.target.value)}
                placeholder={activeTab === "link" ? "Paste the internship link" : "Paste the recruiter message"}
                className="scroll-mt-28 min-w-0 flex-1 bg-transparent py-2.5 text-sm sm:text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                aria-label={activeTab === "link" ? "Internship link to check" : "Recruiter message to check"}
                aria-invalid={errorMessage ? true : undefined}
                aria-describedby={errorMessage ? "guest-input-error" : undefined}
              />
              <button
                type="submit"
                disabled={isRunning || !online}
                title={online ? undefined : "You're offline"}
                className="btn-primary h-11 sm:h-12 shrink-0 px-6 text-sm"
                aria-label={isRunning ? "Running check…" : "Inspect"}
              >
                {isRunning ? (
                  <RotateCw className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>Inspect</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
            {errorMessage && (
              <p id="guest-input-error" role="alert" className="mt-2.5 pl-5 text-sm font-medium text-[var(--status-risk-text)]">
                {errorMessage}
              </p>
            )}
          </Reveal>

          <Reveal variant="blur-in" delay={280} className="mt-4 flex flex-wrap items-center gap-4 max-w-[510px]">
            <div className="flex rounded-full bg-[var(--surface-0)]/72 dark:bg-[var(--surface-0)]/30 border border-[var(--border-light)] backdrop-blur-md p-0.5">
              {modeButton("link", "Link")}
              {modeButton("message", "Message")}
            </div>
            <Link
              href="#workflow"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--warm-accent)] dark:text-[var(--warm-accent)] hover:underline"
            >
              <span>How it works</span>
              <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
