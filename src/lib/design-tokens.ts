/**
 * Internyra Design System Tokens
 * Warm parchment daylight tokens matched by warm charcoal dark tokens.
 */

export const DESIGN_TOKENS = {
  colors: {
    light: {
      canvas: "#FDFBF7",
      canvasSubtle: "#F5F1E9",
      surface: "#FFFFFF",
      surfaceGlass: "rgba(253, 251, 247, 0.72)",
      surfaceBlue: "#EDF3F8",
      inkPrimary: "#141518",
      inkSecondary: "#4A4A4F",
      inkMuted: "#8A8A8F",
      bluePrimary: "#2B6090",
      blueBright: "#3799E0",
      blueMuted: "#7DADC1",
      bluePale: "#D6E6EF",
      line: "rgba(20, 21, 24, 0.10)",
      warmAccent: "#C4956A",
      warmSignal: "#B2745F",
    },
    dark: {
      canvas: "#141518",
      surface: "#1E1F24",
      surfaceRaised: "#2A2B36",
      surfaceGlass: "rgba(30, 31, 36, 0.72)",
      inkPrimary: "#F0EDE8",
      inkSecondary: "#A09E98",
      inkMuted: "#6B6966",
      blueHighlight: "#8CBAD4",
      blueButton: "#5A9CC8",
      blueBright: "#6BAFE0",
      line: "rgba(240, 237, 232, 0.12)",
      warmAccent: "#D4A87A",
      warmSignal: "#D79A83",
    },
  },
  radii: {
    sm: "8px",
    md: "12px",
    lg: "16px",
    xl: "24px",
    full: "9999px",
  },
} as const;

export type DesignTokens = typeof DESIGN_TOKENS;
