import React from "react";

export interface GlassSurfaceProps {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section" | "aside" | "header";
  padded?: boolean;
}

/**
 * Restrained translucent glass surface for hero overlays, floating guidance pills,
 * and key panels. Uses high-contrast text framing and cleanly degrades to opaque surface
 * under `prefers-reduced-transparency: reduce` via CSS utility `.glass-panel`.
 */
export function GlassSurface({
  children,
  className = "",
  as: Tag = "div",
  padded = false,
}: GlassSurfaceProps) {
  return (
    <Tag
      className={`relative glass-capsule text-[var(--ink-primary)] ${
        padded ? "p-4 sm:p-5" : ""
      } ${className}`}
    >
      {children}
    </Tag>
  );
}
