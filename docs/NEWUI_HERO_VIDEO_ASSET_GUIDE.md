# Internyra — NewUI Bird Hero Video & Asset Integration Guide

This guide describes how to drop the final owner-produced bird animation video (e.g., generated via Google Flow) into `Internyra` (`newui` branch) cleanly without breaking poster fallback, reduced-motion accessibility, or mobile layout.

---

## 1. Component & Media Configuration Slot
- **Hero Stage Component**: `src/components/web/BirdHeroMedia.tsx`
- **Media Config**: `src/lib/media.ts` (`HERO_BIRD_MEDIA` & `EXPECTED_HERO_VIDEO_PATHS`)
- **Active Cinematic Wildlife Poster Assets (present on `newui`)**:
  - Desktop (`1920 × 1080`, 16:9): `public/images/brand/internyra-hero-scene.webp`
  - Mobile (`900 × 1200`, 3:4): `public/images/brand/internyra-hero-scene-mobile.webp`
  - *(Legacy `internyra-bird-hero-poster*.webp` assets remain untouched until owner sign-off.)*

### Expected Drop-In Video Locations
Place rendered video files directly in:
- `public/media/internyra-bird-hero.webm` (VP9/AV1 preferred for smallest payload)
- `public/media/internyra-bird-hero.mp4` (H.264 / MP4 fallback for Safari / iOS)

Then enable playback in `src/lib/media.ts`:
```ts
export const HERO_BIRD_MEDIA: HeroMediaConfig = {
  poster: "/images/brand/internyra-hero-scene.webp",
  posterMobile: "/images/brand/internyra-hero-scene-mobile.webp",
  videoWebm: EXPECTED_HERO_VIDEO_PATHS.webm,
  videoMp4: EXPECTED_HERO_VIDEO_PATHS.mp4,
  width: 1920,
  height: 1080,
  alt: "Documentary wildlife photograph of an indigo-sapphire songbird perched on a lichen-dappled branch amid pine foliage and morning valley mist, symbolising a precision optical inspection instrument iris.",
};
```
*(No empty placeholder `.webm`/`.mp4` files are checked in, preventing browser 404 resource errors before the real video exists.)*

---

## 2. Recommended Export Specifications
- **Aspect Ratio**: `16:9` desktop (`1920 × 1080`).
- **Audio**: Strip audio tracks completely (`-an`). `BirdHeroMedia` mounts with `muted playsInline loop autoPlay`.
- **Duration & Pacing**: `6s–8s` seamless continuous loop.
- **File Size Budget**:
  - Target `≤ 2.5 MB` for WebM (`VP9`/`AV1`), `≤ 3.5 MB` for H.264 MP4 (`-movflags +faststart`).
- **Poster Frame**: Extract the settled composition frame as WebP (`public/images/brand/internyra-hero-scene.webp`, `≤ 120 KB`).

---

## 3. Composition Safe Zones, Mobile Crop & Fallbacks
- **Desktop Crop (`≥ 1024px`)**: `Hero.tsx` renders `BirdHeroMedia` full-bleed across the hero canvas (`object-cover object-[74%_40%]`). Keep the bird silhouette, eye catchlight, and branch perch inside the right third (`62%–88%` horizontal) so the left half remains unobstructed valley mist behind headline typography and the submission pill.
- **Mobile Crop (`< 1024px`)**: Vertical `3:4` crop (`aspect-[3/4]`, centered on the songbird + lichen perch + pine twigs) stacks cleanly beneath the inspection input without obscuring text or controls.
- **Motion & Data-Saving Behavior**:
  - Under `prefers-reduced-motion: reduce`, `navigator.connection.saveData === true`, viewports `< 768px`, or network playback error, `BirdHeroMedia` keeps the static WebP poster visible and avoids fetching/playing video.
  - Off-screen scrolling pauses the video via `IntersectionObserver`.

---

## 4. Google Flow 6–8 Second Seamless Loop Prompt
Use this exact prompt when generating the final hero loop in Google Flow (with `public/images/brand/internyra-hero-scene.webp` optionally provided as the start/reference still):

> Close, intimate 16:9 wildlife cinematography filmed on a cinema telephoto lens (135mm f/2.8), seamless 6-to-8-second loop. A real sapphire-indigo songbird perched quietly on a slender lichen-dappled weathered branch in the right third of the frame. Soft out-of-focus foreground pine needles and distant misty evergreen forest bokeh create layered natural depth across an open, calm pale mist-blue morning sky on the left half (reserved as uncluttered negative space for website text). Natural diffused daylight catches realistic feather micro-textures along the crown and wing. Subtle, believable motion: gentle rhythmic chest breathing, a soft breeze stirring two foreground pine needles and delicate shoulder feathers, one slow alert head turn looking left-ahead, and a single natural blink. Imperceptible slow lateral camera drift (almost locked-off frame for a seamless loop). Pure documentary natural colour grading; NO text, NO logos, NO UI elements, NO glowing particles, NO synthetic cyber effects, NO extra birds, NO abrupt camera cuts.
