// Data-access layer for projects. Maps Prisma rows -> the `Project` shape from
// data.ts (the single source of truth), so UI and renderers keep one contract.
import { prisma } from "@/app/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";
import type { Project, BrandGuide, SectionType, DealStatus } from "@/app/lib/data";

// Transliteration map (keyed by unicode escapes so file encoding can't break it).
// Covers German + Cyrillic/Ukrainian + a couple symbols; general Latin accents are
// handled by NFKD below. Scripts with no mapping (CJK, Arabic, …) reduce to empty
// and fall back to "site". This is a general romanization table, not a per-language
// special case.
const CHAR_MAP: Record<string, string> = {
  "ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss",
  "&": "-and-", "@": "-at-",
  // Cyrillic (input is lowercased before lookup)
  "а": "a", "б": "b", "в": "v", "г": "g", "д": "d",
  "е": "e", "ё": "e", "ж": "zh", "з": "z", "и": "i",
  "й": "i", "к": "k", "л": "l", "м": "m", "н": "n",
  "о": "o", "п": "p", "р": "r", "с": "s", "т": "t",
  "у": "u", "ф": "f", "х": "kh", "ц": "ts", "ч": "ch",
  "ш": "sh", "щ": "shch", "ъ": "", "ы": "y", "ь": "",
  "э": "e", "ю": "yu", "я": "ya",
  // Ukrainian extras
  "є": "ie", "і": "i", "ї": "i", "ґ": "g",
};

// Normalize map keys to NFC so they match composed input regardless of how this
// source file was saved (composed vs decomposed umlauts).
const NORM_MAP: Record<string, string> = {};
for (const [k, v] of Object.entries(CHAR_MAP)) NORM_MAP[k.normalize("NFC")] = v;

function slugify(input: string): string {
  const lower = input.normalize("NFC").toLowerCase();
  let mapped = "";
  for (const ch of lower) mapped += NORM_MAP[ch] ?? ch;
  return mapped
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip remaining Latin diacritics
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const RELATIONS = {
  brand: true,
  sections: { orderBy: { order: "asc" as const } },
} satisfies Prisma.ProjectInclude;

type ProjectRow = Prisma.ProjectGetPayload<{ include: typeof RELATIONS }>;

const DEFAULT_BRAND: BrandGuide = {
  primary: "#0f9d6b",
  secondary: "#1f2937",
  headingFont: "Instrument Sans",
  bodyFont: "Inter",
};

function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    businessName: row.businessName,
    city: row.city,
    vertical: row.vertical,
    template: row.template as Project["template"],
    status: row.status,
    subdomain: row.subdomain ?? undefined,
    brand: row.brand
      ? {
          primary: row.brand.primary,
          secondary: row.brand.secondary,
          logoUrl: row.brand.logoUrl ?? undefined,
          headingFont: row.brand.headingFont,
          bodyFont: row.brand.bodyFont,
        }
      : DEFAULT_BRAND,
    sections: row.sections.map((s) => ({
      id: s.id,
      type: s.type as SectionType,
      fields: (s.fields ?? {}) as Record<string, any>,
    })),
  };
}

export async function getProjects(): Promise<Project[]> {
  const rows = await prisma.project.findMany({
    include: RELATIONS,
    orderBy: { createdAt: "desc" },
  });
  return rows.map(mapProject);
}

export async function getProject(id: string): Promise<Project | null> {
  const row = await prisma.project.findUnique({ where: { id }, include: RELATIONS });
  return row ? mapProject(row) : null;
}

export interface CreateProjectInput {
  businessName: string;
  city: string;
  vertical: string;
  template: "klassik" | "modern";
  brand?: Partial<BrandGuide>;
}

// Ensure a unique slug id: base, base-2, base-3, …
async function uniqueId(base: string): Promise<string> {
  let id = base;
  let n = 1;
  while (await prisma.project.findUnique({ where: { id }, select: { id: true } })) {
    n += 1;
    id = `${base}-${n}`;
  }
  return id;
}

// A starter section scaffold for a fresh project. The demo-notice banner is
// mandatory (keeps demos non-commercial). Copy/images get filled by the
// generation pipeline later; for now they're empty placeholders.
function starterSections() {
  return [
    { type: "demo-notice", order: 0, fields: { text: "Nur zur Demonstration · Not for commercial use" } },
    { type: "hero", order: 1, fields: { headline: "", subtext: "", cta: "", image: { url: "", source: "pexels" } } },
    { type: "services", order: 2, fields: { items: [{ title: "", text: "" }, { title: "", text: "" }, { title: "", text: "" }] } },
    { type: "gallery", order: 3, fields: { images: [{ source: "unsplash" }, { source: "pexels" }, { source: "pexels" }, { source: "unsplash" }] } },
    { type: "contact", order: 4, fields: { email: "", phone: "", address: "" } },
  ];
}

export interface UpdateProjectInput {
  status?: DealStatus;
  subdomain?: string | null;
  brand?: Partial<BrandGuide>;
  // Ordered; when present, replaces the project's whole section list.
  sections?: { type: string; fields: unknown }[];
}

export async function updateProject(
  id: string,
  patch: UpdateProjectInput
): Promise<Project | null> {
  const exists = await prisma.project.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return null;

  await prisma.$transaction(async (tx) => {
    if (patch.status !== undefined || patch.subdomain !== undefined) {
      await tx.project.update({
        where: { id },
        data: {
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          ...(patch.subdomain !== undefined ? { subdomain: patch.subdomain } : {}),
        },
      });
    }

    if (patch.brand) {
      const b = { ...DEFAULT_BRAND, ...patch.brand };
      await tx.brandGuide.upsert({
        where: { projectId: id },
        update: {
          primary: b.primary,
          secondary: b.secondary,
          logoUrl: b.logoUrl ?? null,
          headingFont: b.headingFont,
          bodyFont: b.bodyFont,
        },
        create: {
          projectId: id,
          primary: b.primary,
          secondary: b.secondary,
          logoUrl: b.logoUrl ?? null,
          headingFont: b.headingFont,
          bodyFont: b.bodyFont,
        },
      });
    }

    if (patch.sections) {
      await tx.section.deleteMany({ where: { projectId: id } });
      await tx.section.createMany({
        data: patch.sections.map((s, i) => ({
          projectId: id,
          type: s.type,
          order: i,
          fields: (s.fields ?? {}) as Prisma.InputJsonValue,
        })),
      });
    }
  });

  return getProject(id);
}

export async function deleteProject(id: string): Promise<boolean> {
  try {
    await prisma.project.delete({ where: { id } });
    return true;
  } catch {
    return false;
  }
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  // Slugs are always latin/ASCII (transliterated) regardless of the business
  // name's language. CJK names with no romanization fall back to "site".
  const id = await uniqueId(slugify(input.businessName) || "site");
  const brand: BrandGuide = { ...DEFAULT_BRAND, ...input.brand };

  const row = await prisma.project.create({
    data: {
      id,
      businessName: input.businessName,
      city: input.city,
      vertical: input.vertical,
      template: input.template,
      status: "draft",
      brand: {
        create: {
          primary: brand.primary,
          secondary: brand.secondary,
          logoUrl: brand.logoUrl ?? null,
          headingFont: brand.headingFont,
          bodyFont: brand.bodyFont,
        },
      },
      sections: { create: starterSections() },
    },
    include: RELATIONS,
  });
  return mapProject(row);
}
