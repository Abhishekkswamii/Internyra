import React from "react";
import Link from "next/link";
import { InternyraMark } from "./InternyraMark";

interface LogoProps {
  variant?: "icon" | "full" | "horizontal";
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  theme?: "light" | "dark" | "auto";
  asLink?: boolean;
  href?: string;
}

export function Logo({
  variant = "full",
  size = "md",
  className = "",
  theme = "auto",
  asLink = true,
  href = "/",
}: LogoProps) {
  const dimensions = {
    sm: { icon: 24, text: "text-lg" },
    md: { icon: 30, text: "text-xl" },
    lg: { icon: 36, text: "text-2xl" },
    xl: { icon: 44, text: "text-3xl" },
  }[size];

  const textColor =
    theme === "dark"
      ? "text-[#EFF6F8]"
      : theme === "light"
        ? "text-[#1F3659]"
        : "text-[var(--ink-primary)]";

  const markColor =
    theme === "dark"
      ? "text-[#88B6C9]"
      : theme === "light"
        ? "text-[#315E96]"
        : "text-[var(--brand-primary)] dark:text-[#88B6C9]";

  const Content = (
    <div className={`inline-flex items-center gap-2 font-sans select-none ${className}`}>
      <InternyraMark
        size={dimensions.icon}
        state="static"
        className={`${markColor} transition-transform duration-300 group-hover:scale-105`}
      />
      {variant !== "icon" && (
        <span className="inline-flex items-baseline tracking-tight font-bold">
          <span className={`${dimensions.text} ${textColor} font-bold tracking-[-0.03em]`}>
            Internyra
          </span>
          <span
            className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--brand-bright)] ml-0.5 -translate-y-[1px]"
            aria-hidden="true"
          />
        </span>
      )}
    </div>
  );

  if (asLink) {
    return (
      <Link
        href={href}
        aria-label={variant === "icon" ? "Internyra home" : undefined}
        className="group inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)] rounded-lg p-1"
      >
        {Content}
      </Link>
    );
  }

  return Content;
}
