/**
 * Original visual media for Internyra.
 * The Bird / Iris poster lives under public/images/brand/.
 * Drop future owner-supplied Google Flow videos at the documented paths under
 * public/media/ and populate videoWebm/videoMp4 on HERO_BIRD_MEDIA to activate playback.
 */
export interface HeroMediaConfig {
  poster: string;
  posterMobile?: string;
  intro?: string;
  loop?: string;
  videoWebm?: string;
  videoMp4?: string;
  width: number;
  height: number;
  alt: string;
}

export const EXPECTED_HERO_VIDEO_PATHS = {
  webm: "/media/internyra-bird-hero.webm",
  mp4: "/media/internyra-bird-hero.mp4",
} as const;

export const HERO_BIRD_MEDIA: HeroMediaConfig = {
  poster: "/media/internyra-bird-hero-poster.webp",
  posterMobile: "/images/brand/internyra-hero-scene-mobile.webp",
  videoWebm: EXPECTED_HERO_VIDEO_PATHS.webm,
  videoMp4: EXPECTED_HERO_VIDEO_PATHS.mp4,
  width: 1200,
  height: 660,
  alt: "Documentary wildlife photograph of an indigo-sapphire songbird perched on a lichen-dappled branch amid pine foliage and morning valley mist, symbolising a precision optical inspection instrument iris.",
};

export const HERO_MEDIA: HeroMediaConfig = HERO_BIRD_MEDIA;

export const IMAGES = {
  desk: {
    src: "/images/internyra/internship-review-desk.webp",
    small: "/images/internyra/internship-review-desk-640w.webp",
    width: 1264,
    height: 848,
    alt: "A printed offer letter on a stone desk with a glass lens resting on it, a closed laptop, a blue ceramic vase and a notebook in natural window light.",
  },
  evidence: {
    src: "/images/internyra/evidence-layer-detail.webp",
    small: "/images/internyra/evidence-layer-detail-640w.webp",
    width: 1200,
    height: 896,
    alt: "Close-up of translucent paper fibres between two glass layers held by brass knurled posts, lit with a soft blue glow.",
  },
} as const;
