"use client";

import React, { useEffect, useRef, useState } from "react";
import type { HeroMediaConfig } from "@/lib/media";

export interface BirdHeroMediaProps {
  media: HeroMediaConfig;
  focalClass?: string;
  className?: string;
  style?: React.CSSProperties;
  fullBleed?: boolean;
}

/**
 * Video-ready bird hero surface with graceful poster fallback:
 * - Always reserves natural aspect ratio unless rendered full-bleed inside an editorial stage.
 * - Plays muted, inline, looped video when owner-supplied video paths are configured,
 *   reduced-motion is off, save-data is off, and the surface is in viewport.
 * - Falls back silently to the crisp photographic WebP poster on any error or when video is absent.
 */
export function BirdHeroMedia({
  media,
  focalClass = "object-cover object-center md:object-[76%_42%]",
  className = "",
  style,
  fullBleed = false,
}: BirdHeroMediaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [allowMotion, setAllowMotion] = useState(false);

  const hasVideo = Boolean(media.videoWebm || media.videoMp4 || media.loop);

  useEffect(() => {
    if (!hasVideo || typeof window === "undefined") return;
    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const conn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;

    const evaluate = () => {
      const saveData = Boolean(conn?.saveData);
      setAllowMotion(!mqReduced.matches && !saveData);
    };

    evaluate();
    mqReduced.addEventListener("change", evaluate);
    return () => {
      mqReduced.removeEventListener("change", evaluate);
    };
  }, [hasVideo]);

  useEffect(() => {
    const el = containerRef.current;
    const vid = videoRef.current;
    if (!el || !vid || !allowMotion || failed) return;

    const io = new IntersectionObserver((entries) => {
      const visible = entries.some((entry) => entry.isIntersecting);
      if (visible) void vid.play().catch(() => {});
      else vid.pause();
    });
    io.observe(el);
    return () => io.disconnect();
  }, [allowMotion, failed, videoReady]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !allowMotion || failed) return;
    let timer: ReturnType<typeof setTimeout>;
    const handleEnded = () => {
      timer = setTimeout(() => {
        // 2s pause on the final frame before replaying
        vid.currentTime = 0;
        void vid.play().catch(() => {});
      }, 2000);
    };
    vid.addEventListener("ended", handleEnded);
    return () => {
      vid.removeEventListener("ended", handleEnded);
      clearTimeout(timer);
    };
  }, [allowMotion, failed]);

  const mountVideo = hasVideo && allowMotion && !failed;

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden ${fullBleed ? "h-full" : ""} ${className}`}
      style={fullBleed ? style : { aspectRatio: `${media.width} / ${media.height}`, ...style }}
      data-testid="bird-hero-media"
    >
      <picture className="block h-full w-full">
        {media.posterMobile && <source media="(max-width: 767px)" srcSet={media.posterMobile} />}
        <img
          src={media.poster}
          alt={media.alt}
          width={media.width}
          height={media.height}
          fetchPriority="high"
          className={`h-full w-full object-cover ${focalClass}`}
        />
      </picture>

      {mountVideo && (
        <video
          ref={videoRef}
          muted
          playsInline
          autoPlay
          preload="auto"
          poster={media.poster}
          aria-hidden="true"
          onCanPlay={() => setVideoReady(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${focalClass} ${
            videoReady ? "opacity-100" : "opacity-0"
          }`}
        >
          {media.videoWebm && <source src={media.videoWebm} type="video/webm" />}
          {media.videoMp4 && <source src={media.videoMp4} type="video/mp4" />}
          {media.loop && <source src={media.loop} />}
        </video>
      )}
    </div>
  );
}
