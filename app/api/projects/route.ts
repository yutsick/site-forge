// Projects collection: list (GET) + create (POST).
import { NextResponse } from "next/server";
import { getProjects, createProject, type CreateProjectInput } from "@/app/lib/projects";

export const dynamic = "force-dynamic";

export async function GET() {
  const projects = await getProjects();
  return NextResponse.json(projects);
}

export async function POST(req: Request) {
  let body: Partial<CreateProjectInput>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { businessName, city, description, language, vertical, template, brand } = body;
  if (!businessName || !city || !vertical || !template) {
    return NextResponse.json(
      { error: "businessName, city, vertical and template are required" },
      { status: 400 }
    );
  }
  if (template !== "klassik" && template !== "modern") {
    return NextResponse.json({ error: "template must be 'klassik' or 'modern'" }, { status: 400 });
  }

  const project = await createProject({ businessName, city, description, language: language || "en", vertical, template, brand });
  return NextResponse.json(project, { status: 201 });
}
