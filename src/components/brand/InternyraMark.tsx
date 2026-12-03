import React from "react";

export type MarkState = "static" | "scanning" | "attention" | "idle";

export interface InternyraMarkProps {
  size?: 16 | 20 | 24 | 32 | number;
  state?: MarkState;
  className?: string;
  label?: string;
}

/**
 * Canonical Internyra Iris / observation mark.
 * Combines concentric lens arcs, a restrained wing-sweep contour, and a single focal point.
 * Animates only during `scanning` and pauses automatically under `prefers-reduced-motion`.
 */
export function InternyraMark({
  size = 24,
  state = "static",
  className = "",
  label,
}: InternyraMarkProps) {
  const isScanning = state === "scanning";
  const isAttention = state === "attention";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      data-mark-state={state}
    >
      {/* Outer optical observation ring */}
      <circle
        cx="16"
        cy="16"
        r="12.5"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />

      {/* Restrained upper wing / horizon sweep contour */}
      <path
        d="M5.5 16C7.8 10.6 12.2 8.2 16 8.2C20.2 8.2 24.4 10.8 26.5 16"
        stroke="currentColor"
        strokeOpacity="0.72"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Lower optical counter-arc (rotates gently only in active scanning mode) */}
      <g className={isScanning ? "origin-center animate-[spin_5s_linear_infinite] motion-reduce:animate-none" : undefined}>
        <path
          d="M25.8 19.2C23.9 22.8 20.2 24.8 16 24.8C12.2 24.8 8.8 23.1 6.7 20"
          stroke={isAttention ? "var(--warm-signal, currentColor)" : "currentColor"}
          strokeOpacity={isScanning ? "0.9" : "0.55"}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeDasharray={isScanning ? "5 3" : undefined}
        />
      </g>

      {/* Concentric iris reticle */}
      <circle
        cx="16"
        cy="16"
        r="6.25"
        stroke={isAttention ? "var(--warm-signal, currentColor)" : "var(--brand-bright, currentColor)"}
        strokeOpacity="0.75"
        strokeWidth="1.5"
      />

      {/* Focal pupil core */}
      <circle
        cx="16"
        cy="16"
        r="2.4"
        fill={isAttention ? "var(--warm-signal, currentColor)" : "currentColor"}
      />
      <circle cx="17.1" cy="14.9" r="0.85" fill="var(--brand-bright, currentColor)" />
    </svg>
  );
}

export const IrisMark = InternyraMark;
