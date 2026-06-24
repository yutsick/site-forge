import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Fetch stock photo URLs for a query. Prefers Unsplash, falls back to Pexels.
// Returns remote URLs (hotlinked, per provider guidelines) — not re-hosted.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("query") || "business").slice(0, 100);
  const count = Math.min(Math.max(Number(searchParams.get("count") || 1), 1), 10);
  const orientation = searchParams.get("orientation") || "landscape"; // landscape | portrait | squarish

  const unsplash = process.env.UNSPLASH_ACCESS_KEY;
  const pexels = process.env.PEXELS_API_KEY;

  try {
    if (unsplash) {
      const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${count}&orientation=${orientation}&client_id=${unsplash}`;
      const r = await fetch(url);
      if (r.ok) {
        const d = await r.json();
        const images = (d.results || []).map((x: any) => x.urls?.regular).filter(Boolean);
        if (images.length) return NextResponse.json({ images, source: "unsplash" });
      }
    }
    if (pexels) {
      const r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=${count}`, {
        headers: { Authorization: pexels },
      });
      if (r.ok) {
        const d = await r.json();
        const images = (d.photos || []).map((x: any) => x.src?.large).filter(Boolean);
        if (images.length) return NextResponse.json({ images, source: "pexels" });
      }
    }
    return NextResponse.json({ error: "No image provider configured or no results", images: [] }, { status: 502 });
  } catch {
    return NextResponse.json({ error: "Image fetch failed", images: [] }, { status: 502 });
  }
}
