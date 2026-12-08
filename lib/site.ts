/**
 * One source of truth for SEO/meta values, shared by the root layout,
 * robots.txt and the sitemap.
 *
 * The production origin is deployment-specific: prefer an explicit
 * `NEXT_PUBLIC_SITE_URL`, then Vercel's production domain, and fall back to
 * localhost in development so relative metadata URLs still resolve.
 */
export const SITE_NAME = "n0t3s";

export const SITE_TITLE = "n0t3s - a private space for your thoughts";

export const SITE_DESCRIPTION =
  "A fast, private, open-source markdown note editor. Local-first, with AI on demand.";

export const SITE_URL = (() => {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel.replace(/\/+$/, "")}`;
  return "http://localhost:3000";
})();

/** Open Graph card. Drop the rendered 1200x630 image at public/og.png. */
export const OG_IMAGE = {
  url: "/og.png",
  // Next only resolves `url` against metadataBase, so build the secure
  // variant from the origin ourselves.
  secureUrl: `${SITE_URL}/og.png`,
  width: 1200,
  height: 630,
  alt: "n0t3s markdown editor",
  type: "image/png",
} as const;

export const SITE_KEYWORDS = [
  "note taking",
  "notes app",
  "markdown editor",
  "markdown notes",
  "local-first",
  "offline notes",
  "private notes",
  "open source notes",
  "AI note editor",
  "wiki links",
  "PWA",
];
