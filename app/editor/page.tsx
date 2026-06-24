import Link from "next/link";
import { getProject } from "@/app/lib/projects";
import { TopBar, Button } from "@/app/components/ui";
import EditorClient from "./EditorClient";

export const dynamic = "force-dynamic";

export default async function EditorPage({
  searchParams,
}: {
  searchParams: { id?: string };
}) {
  const project = searchParams.id ? await getProject(searchParams.id) : null;

  if (!project) {
    return (
      <div className="min-h-screen">
        <TopBar title="Editor" backHref="/dashboard" />
        <main className="max-w-7xl mx-auto px-10 py-20 text-center space-y-4">
          <h1 className="text-xl font-bold">Site not found</h1>
          <p className="text-sm text-muted-foreground">
            {searchParams.id
              ? `No site with id “${searchParams.id}”.`
              : "No site selected."}
          </p>
          <Link href="/dashboard">
            <Button variant="primary">← Back to dashboard</Button>
          </Link>
        </main>
      </div>
    );
  }

  return <EditorClient project={project} />;
}
