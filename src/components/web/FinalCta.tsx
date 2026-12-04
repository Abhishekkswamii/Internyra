"use client";

import React from "react";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "./Reveal";
import { FluidText } from "./FluidText";
import { IMAGES } from "@/lib/media";

function goToChecker(e: React.MouseEvent) {
  e.preventDefault();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  document.getElementById("guest-input")?.focus({ preventScroll: true });
}

export function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-[#070F1A] section-pad text-white">
      {/* Full-bleed atmospheric backdrop */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={IMAGES.evidence.src}
          srcSet={`${IMAGES.evidence.small} 640w, ${IMAGES.evidence.src} 1200w`}
          sizes="100vw"
          width={IMAGES.evidence.width}
          height={IMAGES.evidence.height}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover object-right opacity-30"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(100deg, rgba(7,15,26,0.97) 0%, rgba(7,15,26,0.80) 50%, rgba(7,15,26,0.45) 100%)",
          }}
        />
      </div>

      <Reveal
        variant="float-in"
        className="relative z-10 editorial-width flex flex-col lg:flex-row lg:items-end justify-between gap-12"
      >
        <div className="max-w-xl">
          <FluidText
            as="h2"
            baseDelay={40}
            wordStepMs={45}
            className="display text-[clamp(2.25rem,5vw,4rem)] !text-[#F0F4F7] !leading-[0.98]"
            segments={[
              { text: "Before you pay, sign, or share an ID —" },
              { text: "look closer.", italic: true, sheen: true, className: "text-[#8DBDD6]" },
            ]}
          />
          <p className="mt-5 max-w-md text-[15px] sm:text-base text-[#C0D0DC] leading-relaxed">
            Submit an internship link or recruiter message and read what public records actually corroborate.
          </p>
        </div>

        <a
          href="#guest-input"
          onClick={goToChecker}
          className="group inline-flex h-13 shrink-0 items-center gap-3 self-start lg:self-end rounded-full bg-white px-8 text-base font-semibold text-[#111B27] transition-all duration-200 hover:bg-[#E0ECEF] active:scale-[0.985]"
        >
          <span>Check an internship</span>
          <ArrowUpRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a>
      </Reveal>
    </section>
  );
}
