import { NextResponse } from "next/server";
import { getProject, updateProject } from "@/app/lib/projects";

export const dynamic = "force-dynamic";

// Deploy = generate the static site and publish it under a subdomain.
// For now this is a "local" deploy: it renders on demand at /api/projects/[id]/site
// and marks the project live. Real Vercel push is wired once VERCEL_API_TOKEN is set.
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const project = await getProject(params.id);
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const domain = process.env.WILDCARD_DOMAIN || "deine-domain.de";
  const subdomain = `${params.id}.${domain}`;

  // TODO(vercel): when VERCEL_API_TOKEN is present, push the rendered bundle to
  // Vercel and assign the wildcard subdomain instead of just marking it live.
  await updateProject(params.id, { status: "live", subdomain });

  return NextResponse.json({
    ok: true,
    subdomain,
    previewUrl: `/api/projects/${params.id}/site`,
    vercel: Boolean(process.env.VERCEL_API_TOKEN),
  });
}

// Tear down: unpublish and revert to draft.
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const updated = await updateProject(params.id, { status: "draft", subdomain: null });
  return updated
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Not found" }, { status: 404 });
}
