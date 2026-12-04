import React from "react";
import { Plus } from "lucide-react";
import { Reveal } from "./Reveal";
import { FluidText } from "./FluidText";

const FAQS = [
  {
    q: "What does it actually check?",
    a: "Link structure and message language are examined locally first. After sign-in, public-web AI research investigates company pages, recruiter corroboration, and contradictions. Anything not tied to a retrieved source is marked unverified.",
  },
  {
    q: "Is a caution signal proof of a scam?",
    a: "No. A caution signal is a reason to verify directly with the organization. Legitimate early-stage teams or university coordinators can still trigger informational checks.",
  },
  {
    q: "Does a clean result mean the offer is safe?",
    a: "No. The strongest outcome is “No major red flags found.” Internyra never certifies employers as risk-free and marks sparse results as “Insufficient evidence.”",
  },
  {
    q: "Where does my data go?",
    a: "Your account and reports stay in your Firestore profile. Public URLs and sanitized descriptions go to AI providers only for investigation. Pasted message text is discarded once the report completes.",
  },
];

export function FaqSection() {
  return (
    <section
      id="faq"
      className="scroll-mt-28 bg-[var(--canvas)] section-pad-sm border-t border-[var(--border-subtle)]"
    >
      <div className="editorial-width">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-28">
            <Reveal variant="blur-in">
              <p className="eyebrow text-[var(--ink-muted)]">Scope &amp; privacy</p>
            </Reveal>
            <FluidText
              as="h2"
              baseDelay={40}
              wordStepMs={50}
              className="display mt-3 text-[clamp(1.85rem,3.2vw,2.75rem)] text-[var(--ink-primary)]"
              segments={[{ text: "Questions" }]}
            />
            <Reveal variant="blur-in" delay={140}>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)] max-w-xs">
                Honest inspection boundaries, source attribution, and automatic message purging.
              </p>
            </Reveal>
          </div>

          <div className="lg:col-span-8 divide-y divide-[var(--border-light)] border-y border-[var(--border-light)]">
            {FAQS.map((f, i) => (
              <Reveal key={f.q} variant="blur-in" delay={i * 65}>
                <details className="group py-5 sm:py-6 transition-colors duration-300">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-base sm:text-lg font-semibold text-[var(--ink-primary)] transition-colors duration-200 group-hover:text-[var(--brand-ink)] [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <Plus className="h-5 w-5 shrink-0 text-[var(--brand-ink)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-open:rotate-45" />
                  </summary>
                  <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)] max-w-2xl">
                    {f.a}
                  </p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
