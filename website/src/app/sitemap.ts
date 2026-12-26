// /sitemap.xml: every public page.
import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const SITE = "https://levlofit.pages.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/privacy", "/terms", "/delete-account"].map((p) => ({ url: `${SITE}${p}` }));
}
