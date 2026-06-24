# SiteForge — Developer Handoff (HANDOFF.md)

> **For the CLI agent picking this up:** This is an internal tool for generating, deploying, and pitching demo websites to German SMBs. Read this whole file before writing code. The conventions in §6 are not optional — they encode decisions made deliberately. When in doubt, preserve the **section-schema as the single source of truth** (§2) and the **token system** (§6.1).

---

## 0. TL;DR — what this is

Pick a German small business → generate a polished, vertical-specific **demo website** in a few clicks → deploy it to a throwaway **subdomain** on Vercel → pitch the business.
- **Deal closes →** generate a classic **WordPress theme (Tailwind + SCF Flexible Content)** and migrate to the client's domain.
- **No deal →** delete the subdomain. Near-zero cost per pitch.

Expected conversion is low (~5%), so **all expensive AI/WordPress work is deferred until a deal is marked "Won."** Phase 1 (this codebase) is the static demo builder only.

**Market:** Germany. UI copy in generated sites is German. Demo sites are explicitly **non-commercial** (visible "Nur zur Demonstration" banner), which keeps image-licensing and legal compliance out of the demo critical path — compliance work happens at handoff.

---

## 1. Project Structure

```
siteforge/
├── app/
│   ├── globals.css          # ★ DESIGN TOKENS — all colors/fonts as commented CSS vars (:root)
│   ├── layout.tsx           # Root layout; loads fonts via <link> (see §7 caveat)
│   ├── page.tsx             # "/" → redirects to /dashboard
│   ├── components/
│   │   └── ui.tsx           # Shared primitives: Button, Badge, Card, TopBar
│   ├── lib/
│   │   └── data.ts          # ★ SECTION-SCHEMA + types + mock data (Phase1→Phase2 bridge)
│   ├── dashboard/page.tsx   # Project pipeline (status badges, filter chips)
│   ├── new/page.tsx         # 3-step wizard in one screen (type → template → brand)
│   ├── editor/page.tsx      # Live preview, pencil edits, AI/image actions, guarded WP button
│   └── deploy/page.tsx      # Subdomain config, deploy/teardown, deal-status tracker
├── tailwind.config.js       # Maps CSS vars → Tailwind utilities (NO hardcoded colors)
├── postcss.config.js
├── next.config.js
├── tsconfig.json            # moduleResolution: "bundler"; paths: { "@/*": ["./*"] }
├── globals.d.ts             # declare module "*.css"
└── package.json

~916 lines of app code. Next.js 14 (App Router) + React 18 + Tailwind 3.
```

**Routes**
| Route | File | Purpose |
|---|---|---|
| `/` | `app/page.tsx` | redirect → `/dashboard` |
| `/dashboard` | `app/dashboard/page.tsx` | list/filter all demo sites |
| `/new` | `app/new/page.tsx` | create-site wizard |
| `/editor?id=<projectId>` | `app/editor/page.tsx` | edit + preview a site |
| `/deploy?id=<projectId>` | `app/deploy/page.tsx` | deploy/manage subdomain + deal status |

> Try `/editor?id=weber-physio` — it's a "won" project, so the **Create WP Tailwind Theme** button is unlocked. All other mock projects show it locked.

---

## 2. Architecture

### 2.1 The section-schema (the most important concept)
A site is **data, not hand-written markup**: an ordered list of typed `Section` objects (see `app/lib/data.ts`).

```ts
interface Section { id: string; type: SectionType; fields: Record<string, any>; }
type SectionType = "hero" | "services" | "gallery" | "testimonials" | "contact" | "demo-notice";
interface Project { id, businessName, city, vertical, template, status, subdomain?, brand, sections[] }
```

**Why this matters:** there are (eventually) two renderers that BOTH read this same schema:
- **Static/React renderer** (Phase 1, partially built) → HTML for the Vercel demo.
- **WordPress/PHP renderer** (Phase 2, NOT built) → classic theme where each `SectionType` maps to an **SCF Flexible Content layout** the client edits in wp-admin.

Design a section once (its fields + layout); both outputs stay in sync. **Never fork the design into two parallel implementations.** If you add a section type, add it to the schema first, then to each renderer.

### 2.2 Phase split (deliberate, cost-driven)
- **Phase 1 — Demo (this repo):** static renderer + deploy + teardown. No PHP, no SCF, no AI spend on losing pitches.
- **Phase 2 — Handoff (post-deal):** triggered ONLY when `project.status === "won"`, behind the **2-confirmation WP button**. Generates the WordPress theme, refines copy, then migrates.

### 2.3 Data flow (target state)
```
Wizard (type, template, brand, business info)
   └─> generate Project + sections[]  (AI copy + Pexels/Unsplash images)
        └─> Editor renders sections[] live; pencil edits mutate fields
             └─> Deploy: build static output from sections[] → Vercel subdomain
                  └─> [if WON] WP renderer reads SAME sections[] → SCF theme .zip → handoff
```

### 2.4 Current vs. target backend
Right now everything is **client-side with mock data** (`MOCK_PROJECTS`). No DB, no API routes, no persistence. See §4 ToDo for the real wiring (Postgres/Prisma, API routes, external services).

---

## 3. Stuff Ready (done & verified)

- ✅ **Next.js 14 App Router app**, production build passes (`npm run build` → all 4 routes prerender clean).
- ✅ **Design token system** — `app/globals.css :root` holds every base color as a **commented, swappable HSL variable** (palette: **Emerald + Zinc**). `tailwind.config.js` maps them via `hsl(var(--x) / <alpha-value>)`. Re-theming = edit `globals.css` only. Dark-mode block stubbed (`.dark`).
- ✅ **Fonts** as swappable vars: `--font-display` (Instrument Sans), `--font-body` (Inter).
- ✅ **Shared UI primitives** (`ui.tsx`): `Button` (primary/secondary/ghost/danger/locked), `Badge` (live/won/pitched/draft), `Card`, `TopBar`.
- ✅ **Dashboard** — grid of project cards, status badges, working filter chips.
- ✅ **New Site wizard** — 3 steps in one screen with stepper: business type (5 verticals), template chooser (2 templates, live mini-preview mockups), brand guide (color pickers, logo dropzone, font fields).
- ✅ **Editor/Preview** — renders a demo site from section data; **pencil affordance** on hover per section; inspector with AI text (Regenerate/Shorten) + image swap (Pexels/Unsplash) buttons; Deploy button; **demo-only banner** always present.
- ✅ **Guarded WP button** — `Create WP Tailwind Theme`, locked (grey) unless `status === "won"`, then opens a **2-checkbox confirm dialog** before enabling "Generate theme."
- ✅ **Deploy/Manage** — subdomain field, live status, Deploy/Open/Tear-down buttons, demo checklist, **deal-status tracker** (draft→live→pitched→won) that gates the WP button.
- ✅ **Section-schema + types** defined in `app/lib/data.ts` with 6 mock projects across all 5 verticals.
- ✅ **Constants**: `VERTICALS` (Restaurant/Café, Friseur/Salon, Physio/Praxis, Handwerk, Dienstleistung), `TEMPLATES` (Klassik = centered hero; Modern = split hero).

**All buttons/actions currently are UI-only** (no network calls yet). That's expected — see ToDo.

---

## 4. ToDo List (prioritized)

### P0 — Make it real (backend foundation)
- [ ] **Persistence:** add Postgres + Prisma. Model `Project`, `Section`, `BrandGuide`, `DealStatus`. Replace `MOCK_PROJECTS` reads with DB queries. Keep the `data.ts` types as the schema contract.
- [ ] **API routes** (`app/api/...`): CRUD for projects; `generate` (AI copy + images); `deploy`; `teardown`; `generate-wp-theme` (Phase 2, guarded).
- [ ] **Auth:** internal-only. Single team. (NextAuth or a simple gate — this is not multi-tenant SaaS.)
- [ ] **State after wizard:** wizard currently routes to a hardcoded editor id. Wire it to actually create a Project row and route to its real id.

### P1 — Generation pipeline (the core value)
- [ ] **AI German copy:** per-section prompts (hero, services, etc.) using business name/city/description from the wizard. Return structured JSON matching each section's `fields`. **Human review via the existing pencil affordance** — never auto-publish. Add "Regenerate/Shorten" backend.
- [ ] **Images:** Pexels + Unsplash API integration keyed off vertical + brand vibe. Wire the "Swap (Pexels/Unsplash)" buttons. Download/cache into the static build. Capture source per image for attribution.
- [ ] **Pencil edit persistence:** clicking a pencil should open an inline editor that writes back to `section.fields` and persists.
- [ ] **Brand guide application:** apply `brand.primary/secondary/fonts` to the rendered demo (currently the preview only partially uses `brand.primary`).

### P1 — Deploy pipeline
- [ ] **Static export of a Project** from `sections[]` (standalone HTML/CSS/JS bundle).
- [ ] **Vercel deploy automation** via Vercel API: create deployment, assign **wildcard-DNS subdomain** `<slug>.<your-domain>`. Wire Deploy/Redeploy.
- [ ] **Teardown:** delete the deployment + subdomain. Wire the "Tear down" button (destructive → confirm).
- [ ] **Status sync:** reflect real deploy status (building/live/failed) in the UI.

### P2 — Phase 2: WordPress/SCF renderer (POST-DEAL ONLY)
- [ ] **PHP renderer** reading the SAME `sections[]`: emit a **classic theme** (`header.php`, `footer.php`, `front-page.php`, `functions.php` enqueuing **pre-compiled Tailwind** `style.css` — no build tooling required on the client server).
- [ ] **SCF Flexible Content:** map each `SectionType` → an SCF layout (hero layout, services layout, …) so the client can reorder/edit blocks in wp-admin. SCF is the **free** WordPress.org fork of ACF (former Pro features incl. Flexible Content) — **no license needed**.
- [ ] **Theme packaging:** output a `.zip` from the guarded WP button flow.
- [ ] **Compliance at handoff (NOT on demos):** real Impressum + Datenschutzerklärung pages, and a compliant cookie/consent setup (Germany = strict; §25 TDDDG, consent-only, banner must not obscure content). Use a vetted Impressum generator — do not hand-author legal text.

### P2 — Polish
- [ ] Logo upload (real storage).
- [ ] Dark mode (tokens already stubbed in `.dark`).
- [ ] Empty/loading/error states; toasts.
- [ ] Second template per vertical fully fleshed out; expand template library.
- [ ] German-native copy QA step before a site can be marked "pitched."

---

## 5. Tech Stack & External Services

| Concern | Choice | Notes |
|---|---|---|
| Framework | Next.js 14 (App Router) | build verified |
| UI | React 18 + Tailwind 3 | tokens via CSS vars |
| Fonts | Instrument Sans + Inter | swappable vars |
| DB (todo) | Postgres + Prisma | schema = `data.ts` types |
| Hosting / deploy | **Vercel API + wildcard DNS** | per-prospect subdomains |
| Images | **Pexels + Unsplash APIs** | free tiers; capture attribution |
| AI copy | LLM API | German, per-section, structured JSON |
| WordPress (Phase 2) | Classic theme + **SCF** | free; Flexible Content layouts |

**Env vars you'll need (create `.env.local`):**
```
DATABASE_URL=
VERCEL_API_TOKEN=
VERCEL_PROJECT_ID=
VERCEL_TEAM_ID=
WILDCARD_DOMAIN=deine-domain.de
PEXELS_API_KEY=
UNSPLASH_ACCESS_KEY=
ANTHROPIC_API_KEY=        # or chosen LLM provider
AUTH_SECRET=
```

---

## 6. Conventions (do not violate)

### 6.1 Theming — one source of truth
- **All colors live in `app/globals.css :root`** as commented HSL triples (no commas: `160 84% 32%`). `tailwind.config.js` only references them. **Never hardcode a hex/rgb in a component.** To recolor the app, edit `globals.css`.
- Use semantic Tailwind classes that map to tokens: `bg-surface`, `text-foreground`, `text-muted-foreground`, `bg-accent`, `border-border`, `bg-success-soft`, `text-danger`, `bg-locked`, etc.
- Two app fonts only: `font-display` (headings) and `font-body` (UI/body).
- **Exception:** the *generated demo sites* get their own colors from `project.brand` at render time — that's intentional and separate from the app chrome tokens.

### 6.2 Code
- App Router; client components need `"use client"`. Pages using `useSearchParams` must be wrapped in `<Suspense>` (see editor/deploy).
- Path alias `@/*` → repo root (`tsconfig.json`).
- Keep the section-schema in `data.ts` authoritative; UI and (future) renderers read from it.
- Prefer the shared primitives in `ui.tsx` over re-styling raw elements.

### 6.3 Product guardrails (these are features, not bugs)
- **WP generation is gated**: only when `status === "won"`, behind 2 confirmations. Do not "simplify" this away — it prevents burning AI tokens on the 95% of pitches that don't close.
- **Every demo site shows the "Nur zur Demonstration / Not for commercial use" banner.** Keep it. It's what keeps demos non-commercial.
- **AI copy is always human-reviewable** (pencil affordance). Never auto-publish generated German copy to a pitch.

---

## 7. Known Caveats / Gotchas

- **Fonts load via `<link>` to Google Fonts** in `layout.tsx` (not `next/font`). This was to avoid a build-time fetch in a restricted sandbox. On a normal machine/Vercel you can switch to `next/font/google` — there's a comment in the file. Token vars stay identical either way.
- **No persistence yet** — refresh loses any in-memory state; everything reads `MOCK_PROJECTS`.
- **All action buttons are UI-only** until the API routes in §4 exist.
- **The wizard's "Generate site" routes to a fixed demo id** — replace with real project creation.
- `tsconfig.json` uses `moduleResolution: "bundler"` and drops `baseUrl` (modern TS deprecation). Keep it.

---

## 8. How to Run

```bash
npm install
npm run dev        # http://localhost:3000 → /dashboard
npm run build      # verify production build before committing
```

## 9. Suggested first sprint for the CLI agent
1. Add Prisma + Postgres; migrate the `data.ts` types into schema; seed with the current mock projects.
2. Build `POST /api/projects` and wire the wizard to create a real project + route to its id.
3. Implement the Pexels/Unsplash image fetch + wire the swap buttons.
4. Implement AI German copy generation per section + wire Regenerate/Shorten + pencil-edit persistence.
5. Then tackle the Vercel deploy + subdomain pipeline.
6. Leave the WordPress/SCF renderer (Phase 2) for last — it's only needed on won deals.

> Keep the section-schema sacred and the token system intact, and everything else composes cleanly.