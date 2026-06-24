import { getProject } from "@/app/lib/projects";
import { renderSiteHtml } from "@/app/lib/render";

export const dynamic = "force-dynamic";

// Returns the fully-rendered standalone demo site (HTML + inline CSS).
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const project = await getProject(params.id);
  if (!project) return new Response("Not found", { status: 404 });
  return new Response(renderSiteHtml(project), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
