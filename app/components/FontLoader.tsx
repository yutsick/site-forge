"use client";

import { useEffect } from "react";
import { googleFontsHref } from "@/app/lib/data";

// Injects a Google Fonts <link> for the given families so previews render in
// the actual fonts. De-dupes by href; safe to mount many times.
export function FontLoader({ families }: { families: string[] }) {
  const key = families.filter(Boolean).join(",");
  useEffect(() => {
    const href = googleFontsHref(families);
    if (!href) return;
    if (document.querySelector(`link[data-gf="${href}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.dataset.gf = href;
    document.head.appendChild(link);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}
