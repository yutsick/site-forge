/* ============================================================================
   SECTION SCHEMA — the single source of truth for a generated site.
   ----------------------------------------------------------------------------
   A site is an ordered list of typed sections. The v1 static renderer reads
   this to produce HTML for Vercel. AFTER a deal closes, the (Phase 2) WordPress
   renderer reads the SAME schema to emit a classic theme + SCF Flexible Content
   layouts — so no design is authored twice and the two outputs never drift.
   ========================================================================== */

import { t } from "@/app/lib/i18n";

export type SectionType =
  | "hero"
  | "services"
  | "about"
  | "gallery"
  | "team"
  | "testimonials"
  | "pricing"
  | "hours"
  | "faq"
  | "cta"
  | "contact"
  | "demo-notice";

export interface Section {
  id: string;
  type: SectionType;
  // Free-form fields per type; each field is independently AI-fillable and
  // pencil-editable in the editor. Images carry a source for attribution.
  fields: Record<string, any>;
}

export interface BrandGuide {
  primary: string;   // hex — becomes the generated site's accent
  secondary: string;
  logoUrl?: string;
  headingFont: string;
  bodyFont: string;
}

export type DealStatus = "draft" | "live" | "pitched" | "won";

export interface Project {
  id: string;
  businessName: string;
  city: string;
  description: string; // free-form brief (any language)
  language: string; // site language ISO code (de, en, uk, …)
  vertical: string;
  template: "klassik" | "modern";
  status: DealStatus;
  subdomain?: string;
  brand: BrandGuide;
  sections: Section[];
}

/* ---- The 5 launch verticals (German SMB) -------------------------------- */
export const VERTICALS = [
  { id: "restaurant", icon: "🍽️", label: "Restaurant / Café" },
  { id: "salon", icon: "✂️", label: "Friseur / Salon" },
  { id: "physio", icon: "🩺", label: "Physio / Praxis" },
  { id: "handwerk", icon: "🔧", label: "Handwerk" },
  { id: "service", icon: "💼", label: "Dienstleistung" },
];

/* ---- The 2 templates per vertical --------------------------------------- */
export const TEMPLATES = [
  { id: "klassik", name: "Klassik", tagline: "Centered hero · 3 services · gallery", layout: "centered" },
  { id: "modern", name: "Modern", tagline: "Split hero · alternating rows", layout: "split" },
];

export const STATUS_LABEL: Record<DealStatus, string> = {
  draft: "Draft", live: "Live", pitched: "Pitched", won: "Won ✓",
};

/* ---- Curated Google Fonts for the brand guide --------------------------- */
// Picked so the user never has to guess a font name. All load from Google Fonts.
export const FONTS = [
  "Inter", "Instrument Sans", "Roboto", "Open Sans", "Lato", "Montserrat",
  "Poppins", "Raleway", "Nunito", "Work Sans", "DM Sans", "Manrope",
  "Space Grotesk", "Rubik", "Source Sans 3", "Playfair Display",
  "Merriweather", "Lora", "Oswald", "Quicksand",
];

/* ---- Block palette ------------------------------------------------------- */
// Every block type the builder can add (demo-notice is mandatory, not listed).
// Both renderers (editor preview + render.ts) read these same types.
export const BLOCKS: { type: SectionType; label: string; icon: string }[] = [
  { type: "hero", label: "Hero", icon: "⛰️" },
  { type: "services", label: "Leistungen", icon: "🛠️" },
  { type: "about", label: "Über uns", icon: "📄" },
  { type: "gallery", label: "Galerie", icon: "🖼️" },
  { type: "team", label: "Team", icon: "👥" },
  { type: "testimonials", label: "Stimmen", icon: "⭐" },
  { type: "pricing", label: "Preise", icon: "💶" },
  { type: "hours", label: "Öffnungszeiten", icon: "🕒" },
  { type: "faq", label: "FAQ", icon: "❓" },
  { type: "cta", label: "CTA-Banner", icon: "📣" },
  { type: "contact", label: "Kontakt", icon: "✉️" },
];

export const BLOCK_LABEL: Record<string, string> = Object.fromEntries(
  BLOCKS.map((b) => [b.type, b.label])
);

// Fresh default fields for a newly added block, in the given site language.
export function defaultFields(type: SectionType, lang: string = "en"): Record<string, any> {
  const s = t(lang);
  switch (type) {
    case "hero":
      return { headline: "", subtext: "", cta: "", image: { url: "", source: "upload" } };
    case "services":
      return { items: [{ title: "", text: "" }, { title: "", text: "" }, { title: "", text: "" }] };
    case "about":
      return { heading: s.aboutHeading, text: "", image: { url: "" } };
    case "gallery":
      return { images: [{ source: "upload" }, { source: "upload" }, { source: "upload" }, { source: "upload" }] };
    case "team":
      return { heading: s.teamHeading, members: [{ name: "", role: "", image: "" }, { name: "", role: "", image: "" }] };
    case "testimonials":
      return { heading: s.testimonialsHeading, items: [{ quote: "", author: "" }, { quote: "", author: "" }] };
    case "pricing":
      return { heading: s.pricingHeading, items: [{ title: "", price: "", desc: "" }, { title: "", price: "", desc: "" }] };
    case "hours":
      return { heading: s.hoursHeading, rows: [{ day: "", time: "" }, { day: "", time: "" }, { day: "", time: "" }] };
    case "faq":
      return { heading: s.faqHeading, items: [{ q: "", a: "" }, { q: "", a: "" }] };
    case "cta":
      return { heading: "", text: "", cta: "" };
    case "contact":
      return { email: "", phone: "", address: "" };
    case "demo-notice":
      return { text: s.demoBanner };
    default:
      return {};
  }
}

// Pick a readable text color (near-black or white) for a given background hex,
// based on perceived luminance. Used so text on brand colors stays contrasty.
export function contrastColor(hex: string): string {
  const h = (hex || "").replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return "#ffffff";
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "#111111" : "#ffffff";
}

// Build a Google Fonts stylesheet href for one or more families.
export function googleFontsHref(families: string[]): string {
  const uniq = Array.from(new Set(families.map((f) => f.trim()).filter(Boolean)));
  if (uniq.length === 0) return "";
  const q = uniq
    .map((f) => `family=${f.replace(/\s+/g, "+")}:wght@400;500;600;700`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${q}&display=swap`;
}
