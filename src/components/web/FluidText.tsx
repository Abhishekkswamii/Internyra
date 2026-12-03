"use client";

import React, { useEffect, useRef } from "react";

export interface FluidSegment {
  text: string;
  accent?: boolean;
  italic?: boolean;
  sheen?: boolean;
  className?: string;
  breakBefore?: boolean;
}

interface FluidTextProps {
  as?: "h1" | "h2" | "h3" | "p" | "span";
  segments: FluidSegment[];
  immediate?: boolean;
  baseDelay?: number;
  wordStepMs?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Water-flow staggered word choreography.
 * Splits copy into individually timed word spans inside a single unbroken heading/paragraph
 * so words ripple across horizontally with blur dissolve and gentle easing.
 * Respects `prefers-reduced-motion: reduce` completely via CSS.
 */
export function FluidText({
  as: Tag = "h2",
  segments,
  immediate = false,
  baseDelay = 40,
  wordStepMs = 44,
  className = "",
  style,
}: FluidTextProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (immediate) return;
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.classList.add("is-in");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
          } else {
            entry.target.classList.remove("is-in");
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [immediate]);

  let wordIdx = 0;

  return (
    <Tag
      ref={ref as React.RefObject<never>}
      className={`${immediate ? "fluid-immediate" : "fluid-group"} ${className}`}
      style={style}
    >
      {segments.map((seg, sIdx) => {
        const words = seg.text.trim().split(/\s+/).filter(Boolean);
        const segClasses = [
          seg.italic ? "serif font-normal" : "",
          seg.accent ? "text-[var(--brand-ink)]" : "",
          seg.sheen ? "water-sheen" : "",
          seg.className ?? "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <React.Fragment key={`${sIdx}-${seg.text.slice(0, 12)}`}>
            {seg.breakBefore ? <br className="hidden sm:inline" /> : sIdx > 0 ? " " : null}
            <span className={segClasses || undefined}>
              {words.map((word, wIdx) => {
                const idx = wordIdx++;
                return (
                  <React.Fragment key={`${idx}-${word}`}>
                    {wIdx > 0 ? " " : null}
                    <span
                      className="fluid-word"
                      style={{
                        ["--wi" as string]: idx,
                        ["--wd" as string]: `${baseDelay}ms`,
                        ["--wstep" as string]: `${wordStepMs}ms`,
                      }}
                    >
                      {word}
                    </span>
                  </React.Fragment>
                );
              })}
            </span>
          </React.Fragment>
        );
      })}
    </Tag>
  );
}
