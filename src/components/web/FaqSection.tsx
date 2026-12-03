import React from "react";
import { Plus } from "lucide-react";
import { Reveal } from "./Reveal";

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
      <div className="editorial-width max-w-3xl">
        <Reveal variant="float-in">
          <h2 className="display text-[clamp(1.75rem,3vw,2.5rem)] text-[var(--ink-primary)]">
            Questions
          </h2>
        </Reveal>

        <div className="mt-8 divide-y divide-[var(--border-light)] border-y border-[var(--border-light)]">
          {FAQS.map((f, i) => (
            <Reveal key={f.q} variant="blur-in" delay={i * 40}>
              <details className="group py-5 sm:py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-base sm:text-lg font-semibold text-[var(--ink-primary)] [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Plus className="h-5 w-5 shrink-0 text-[var(--brand-ink)] transition-transform duration-300 group-open:rotate-45" />
                </summary>
                <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)] max-w-xl">
                  {f.a}
                </p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
