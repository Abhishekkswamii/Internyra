"use client";

import React, { useEffect, useRef, useState } from "react";
import { InternyraMark } from "@/components/brand/InternyraMark";
import { FluidText } from "@/components/web/FluidText";

const STEPS = [
  {
    n: "01",
    title: "Submit the opportunity.",
    body: "Paste an internship link or recruiter message. Your request is saved privately right away.",
  },
  {
    n: "02",
    title: "Evidence is examined.",
    body: "After you sign in, public corporate records and web sources are investigated. Every fact requires a source and quote.",
  },
  {
    n: "03",
    title: "Read what deserves a closer look.",
    body: "Confirmed facts, sender claims, contradictions, unknowns, and clear next actions — all separated.",
  },
];

export function ThreeSteps() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      if (total <= 0) return;
      const p = Math.min(1, Math.max(0, -r.top / total));
      setProgress(p);
      setActive(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length * 0.999)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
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
    <section id="steps" className="scroll-mt-28 bg-[var(--canvas)] border-t border-[var(--border-subtle)]">
      {/* Desktop: scroll-linked pinned layout */}
      <div ref={trackRef} className="steps-track relative hidden lg:block" style={{ height: "200vh" }}>
        <div className="sticky top-0 flex h-screen items-center">
          <div className="editorial-width grid grid-cols-12 items-center gap-14 w-full">
            <div className="col-span-5">
              <p className="text-xs font-medium tracking-[0.08em] uppercase text-[var(--brand-ink)]">
                How it works
              </p>
              <FluidText
                as="h2"
                baseDelay={40}
                wordStepMs={50}
                className="display mt-4 text-[clamp(2rem,3.5vw,3rem)] text-[var(--ink-primary)]"
                segments={[
                  { text: "Three steps to" },
                  { text: "one", italic: true, accent: true, sheen: true },
                  { text: "evidence brief." },
                ]}
              />
            </div>

            <div className="col-span-7">
              <div className="relative">
                {/* Progress track */}
                <div
                  aria-hidden="true"
                  className="absolute left-0 top-0 bottom-0 w-px bg-[var(--border-medium)]"
                >
                  <div
                    className="w-full bg-[var(--brand-bright)] origin-top transition-transform duration-100"
                    style={{ height: "100%", transform: `scaleY(${progress})` }}
                  />
                </div>

                <ol className="space-y-10 pl-10">
                  {STEPS.map((s, i) => {
                    const isActive = i === active;
                    return (
                      <li
                        key={s.n}
                        className={`transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${isActive ? "translate-x-2" : "translate-x-0"}`}
                        aria-current={isActive ? "step" : undefined}
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <InternyraMark
                            size={20}
                            state={isActive ? "scanning" : "static"}
                            className={isActive ? "text-[var(--brand-ink)]" : "text-[var(--ink-muted)]"}
                          />
                          <span className={`text-xs font-medium tabular-nums transition-colors duration-300 ${isActive ? "text-[var(--brand-ink)]" : "text-[var(--ink-muted)]"}`}>
                            Step {s.n}
                          </span>
                        </div>
                        <h3 className={`display-alt text-2xl xl:text-3xl transition-colors duration-300 ${isActive ? "text-[var(--ink-primary)]" : "text-[var(--ink-secondary)]"}`}>
                          {s.title}
                        </h3>
                        <p className={`mt-2 text-[15px] leading-relaxed max-w-md transition-colors duration-300 ${isActive ? "text-[var(--ink-secondary)]" : "text-[var(--ink-muted)]"}`}>
                          {s.body}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile: clean vertical list */}
      <div className="editorial-width section-pad lg:hidden">
        <p className="text-xs font-medium tracking-[0.08em] uppercase text-[var(--brand-ink)]">
          How it works
        </p>
        <FluidText
          as="h2"
          baseDelay={40}
          wordStepMs={50}
          className="display mt-3 text-[clamp(1.75rem,4vw,2.5rem)] text-[var(--ink-primary)]"
          segments={[{ text: "Three steps to one evidence brief." }]}
        />
        <ol className="mt-10 space-y-8">
          {STEPS.map((s) => (
            <li key={s.n} className="flex gap-5 border-t border-[var(--border-light)] pt-6">
              <span className="pt-1 text-sm font-bold text-[var(--brand-ink)] tabular-nums shrink-0">
                {s.n}
              </span>
              <div>
                <h3 className="text-xl font-semibold tracking-tight text-[var(--ink-primary)]">
                  {s.title}
                </h3>
                <p className="mt-1.5 text-[15px] text-[var(--ink-secondary)] leading-relaxed">
                  {s.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
