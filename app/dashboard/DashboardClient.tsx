"use client";

import { useState } from "react";
import Link from "next/link";
import { TopBar, Card, Badge, Button } from "@/app/components/ui";
import { VERTICALS, STATUS_LABEL, type Project } from "@/app/lib/data";

const FILTERS = ["All", "Draft", "Live", "Pitched", "Won"];

export default function DashboardClient({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState("All");

  const visible = projects.filter(
    (p) => filter === "All" || STATUS_LABEL[p.status].startsWith(filter)
  );
  const liveCount = projects.filter((p) => p.status === "live").length;
  const wonCount = projects.filter((p) => p.status === "won").length;

  return (
    <div className="min-h-screen">
      <TopBar title="yts.prof" />
      <main className="max-w-7xl mx-auto px-10 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Your demo sites</h1>
            <p className="text-[13px] text-muted-foreground mt-0.5">
              {projects.length} sites · {liveCount} live · {wonCount} won
            </p>
          </div>
          <Link href="/new">
            <Button variant="primary">+ New Site</Button>
          </Link>
        </div>

        <div className="flex gap-2 mb-6">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border border-border transition-colors ${
                filter === f ? "bg-foreground text-background" : "bg-surface text-muted-foreground hover:bg-surface-muted"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
            No sites{filter !== "All" ? ` in “${filter}”` : ""} yet.{" "}
            <Link href="/new" className="text-accent font-medium">Create one →</Link>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-5">
            {visible.map((p) => {
              const vert = VERTICALS.find((v) => v.id === p.vertical);
              return (
                <Link key={p.id} href={`/editor?id=${p.id}`}>
                  <Card className="p-3.5 hover:shadow-pop transition-shadow cursor-pointer">
                    <div className="h-[70px] rounded-sm bg-surface-muted mb-3 flex items-center justify-center text-2xl">
                      {vert?.icon}
                    </div>
                    <div className="font-semibold text-sm">{p.businessName}</div>
                    <div className="text-xs text-muted-foreground mb-2.5">
                      {vert?.label} · {p.city}
                    </div>
                    <Badge tone={p.status}>{STATUS_LABEL[p.status]}</Badge>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
