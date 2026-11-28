import { ImageResponse } from "next/og";
import { chapterBySlug, chapters } from "@/lib/handbook";

/** Each chapter's share picture, made at build time: graphite, the chapter's number and title, the brand bubble. */
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A Levlofit Handbook chapter";
export const dynamicParams = false;
export const generateStaticParams = () => chapters.map((c) => ({ slug: c.slug }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const c = chapterBySlug((await params).slug);
  const n = c ? String(c.number ?? chapters.indexOf(c) + 1).padStart(2, "0") : "";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0E0E10", color: "#F0EEE9", padding: 72 }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 28, letterSpacing: 4, color: "#9A9690" }}>
          THE HANDBOOK · CHAPTER {n}
        </div>
        <div style={{ display: "flex", fontSize: (c?.title.length ?? 0) > 42 ? 64 : 80, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, maxWidth: 1000 }}>
          {c?.title ?? "The Handbook"}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 26, color: "#9A9690", maxWidth: 900 }}>{c ? `${c.minutes} min read, with sources` : ""}</div>
          <div style={{ display: "flex", width: 44, height: 44, borderRadius: 22, background: "#FF6A1A" }} />
        </div>
      </div>
    ),
    size,
  );
}
