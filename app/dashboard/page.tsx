import { getProjects } from "@/app/lib/projects";
import DashboardClient from "./DashboardClient";

// Always read fresh from the DB at request time (no static caching).
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const projects = await getProjects();
  return <DashboardClient projects={projects} />;
}
