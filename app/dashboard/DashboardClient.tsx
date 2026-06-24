"use client";

import { useState } from "react";
import Link from "next/link";
import { TopBar, Card, Badge, Button } from "@/app/components/ui";
import { VERTICALS, STATUS_LABEL, type Project } from "@/app/lib/data";

const FILTERS = ["All", "Draft", "Live", "Pitched", "Won"];

export default function DashboardClient({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState("All");
  const [items, setItems] = useState<Project[]>(projects);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const visible = items.filter((p) => filter === "All" || STATUS_LABEL[p.status].startsWith(filter));
  const liveCount = items.filter((p) => p.status === "live").length;
  const wonCount = items.filter((p) => p.status === "won").length;

  async function remove(p: Project) {
    setMenuId(null);
    if (!confirm(`Delete “${p.businessName}”? This can't be undone.`)) return;
    setDeletingId(p.id);
    try {
      const res = await fetch(`/api/projects/${p.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setItems((prev) => prev.filter((x) => x.id !== p.id));
    } catch {
      alert("Delete failed.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="min-h-screen">
      <TopBar title="yts.prof" />
      <main className="max-w-7xl mx-auto px-10 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Your demo sites</h1>
            <p className="text-[13px] text-muted-foreground mt-0.5">
              {items.length} sites · {liveCount} live · {wonCount} won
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
                <div key={p.id} className={`relative ${deletingId === p.id ? "opacity-50 pointer-events-none" : ""}`}>
                  <Link href={`/editor?id=${p.id}`}>
                    <Card className="p-3.5 hover:shadow-pop transition-shadow cursor-pointer">
                      <div className="h-[70px] rounded-sm bg-surface-muted mb-3 flex items-center justify-center text-2xl">
                        {vert?.icon}
                      </div>
                      <div className="font-semibold text-sm pr-6">{p.businessName}</div>
                      <div className="text-xs text-muted-foreground mb-2.5">
                        {vert?.label} · {p.city}
                      </div>
                      <Badge tone={p.status}>{STATUS_LABEL[p.status]}</Badge>
                    </Card>
                  </Link>

                  {/* kebab menu */}
                  <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenuId(menuId === p.id ? null : p.id); }}
                    title="More"
                    className="absolute top-2.5 right-2.5 h-7 w-7 rounded-full flex items-center justify-center text-muted-foreground hover:bg-surface-muted"
                  >
                    ⋯
                  </button>
                  {menuId === p.id && (
                    <div className="absolute top-9 right-2.5 z-20 w-32 rounded-md border border-border bg-surface shadow-pop py-1">
                      <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); remove(p); }}
                        className="w-full text-left px-3 py-2 text-xs text-danger hover:bg-surface-muted"
                      >
                        🗑 Delete
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* click-away to close the menu */}
      {menuId && <div className="fixed inset-0 z-10" onClick={() => setMenuId(null)} />}
    </div>
  );
}
