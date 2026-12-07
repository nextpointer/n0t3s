/**
 * Timeline for the landing (empty-state) entrance, in milliseconds from mount.
 *
 * Each step starts after the previous one has finished. BlurText's own run
 * lasts `stepDuration * 2` plus the per-piece stagger, so the gaps below leave
 * a little room: hero line 1 → hero line 2 → subline → buttons, then the
 * eyebrow/watermark and finally the navbar.
 */
export const LANDING_REVEAL = {
  heroLine2: 0,
  subline: 1050,
  buttons: 1050,
  eyebrow: 1050,
  watermark: 1050,
  navbar: 1050,
} as const;

/** Fast blur settings shared by the landing lines. */
export const LANDING_BLUR = {
  stepDuration: 0.25,
  heroStagger: 0,
  sublineStagger: 10,
} as const;

/** Shared easing for the landing reveal, matching BlurText's feel. */
export const LANDING_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
