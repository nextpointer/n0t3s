/**
 * Timeline for the landing (empty-state) entrance, in milliseconds from mount.
 *
 * Three phases, each starting after the previous one has finished:
 *   1. the hero line blur-opens;
 *   2. the editor demo video reveals;
 *   3. everything else - eyebrow, subline, buttons, watermark and navbar.
 *
 * BlurText's own run lasts `stepDuration * 2` plus the per-piece stagger, so
 * the gaps below leave a little room.
 */
export const LANDING_REVEAL = {
  heroLine2: 0,
  video: 900,
  eyebrow: 1500,
  subline: 1500,
  buttons: 1500,
  watermark: 1500,
  navbar: 1500,
} as const;

/** Fast blur settings shared by the landing lines. */
export const LANDING_BLUR = {
  stepDuration: 0.25,
  heroStagger: 0,
  // The subline joins the third phase, so it runs with the other elements
  // (no stagger, shorter steps) instead of trailing behind them.
  sublineStagger: 0,
  sublineStepDuration: 0.12,
} as const;

/** Shared easing for the landing reveal, matching BlurText's feel. */
export const LANDING_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
