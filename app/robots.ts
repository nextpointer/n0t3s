import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * Notes live in the visitor's browser, so the note routes have nothing to
 * index - only the shell pages do.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/note/", "/new", "/offline"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
