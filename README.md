# SiteForge

Internal tool for generating demo websites for small businesses: pick a business → build a vertical-specific demo site in a few clicks → share it with the prospect. When a deal is won, the same section data is used to produce a WordPress theme (Phase 2).

Full spec, conventions and roadmap: [HANDOFF.md](HANDOFF.md).

## Stack

- Next.js 14 (App Router), React 18, TypeScript
- Tailwind CSS 3 — design tokens as CSS variables in `app/globals.css`
- Prisma 7 + PostgreSQL (`@prisma/adapter-pg`)
- OpenAI (copy generation), DeepL (brief translation), Unsplash / Pexels (images)

## Features

- Dashboard with project pipeline and status filters
- Create-site wizard (type → template → brand → language)
- Block builder: 11 block types, drag-and-drop palette, inline editing, autosave
- Per-block AI generation of text and images
- Generated sites in 10 languages (en, de, uk, fr, es, it, pl, nl, cs, sk)
- Static HTML renderer — demo sites served at `/api/projects/<id>/site`

## Getting started

Requirements: Node.js ≥ 20, Docker.

```bash
npm install
cp .env.example .env.local     # fill in values
docker compose up -d           # local Postgres on port 5433
npm run db:migrate
npm run dev                    # http://localhost:3000
```

## Environment variables

Set in `.env.local` (local) or in the hosting provider's variables (production).

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string (`postgresql://...`) |
| `OPENAI_API_KEY` | AI copy generation |
| `OPENAI_MODEL` | Optional, default `gpt-4o-mini` |
| `DEEPL_API_KEY` | Translating the project brief into the site language |
| `DEEPL_API_URL` | Optional, default `https://api-free.deepl.com` (use `https://api.deepl.com` for Pro) |
| `UNSPLASH_ACCESS_KEY` | Images |
| `PEXELS_API_KEY` | Image fallback |
| `WILDCARD_DOMAIN` | Domain for demo subdomains, default `deine-domain.de` (not wired yet) |
| `VERCEL_API_TOKEN` | Vercel deploy (not wired yet) |

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | `prisma generate` + production build |
| `npm run start` | Apply migrations + start production server |
| `npm run db:migrate` | Create / apply migrations (dev) |
| `npm run db:studio` | Prisma Studio |
| `npm run db:reset` | Reset database |

## Project structure

```
app/
├── globals.css        # design tokens (colors, fonts)
├── lib/
│   ├── data.ts        # section schema — single source of truth
│   ├── render.ts      # static HTML renderer
│   ├── i18n.ts        # site languages
│   ├── deepl.ts       # DeepL client
│   └── prisma.ts      # Prisma client
├── api/               # generate, images, projects
├── dashboard/  new/  editor/  deploy/
prisma/                # schema, migrations, seed
```

## Deployment

Deployed on Railway (app + managed Postgres). Migrations run automatically on start.
