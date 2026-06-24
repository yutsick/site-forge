"use client";

import { useState } from "react";
import { TopBar, Card, Button } from "@/app/components/ui";
import { type DealStatus, type Project } from "@/app/lib/data";

const DEAL_STAGES: { key: DealStatus; label: string }[] = [
  { key: "draft", label: "Draft" },
  { key: "live", label: "Live (demo up)" },
  { key: "pitched", label: "Pitched" },
  { key: "won", label: "Won ✓ → unlock WP" },
];

const CHECKLIST = [
  { ok: true, label: "Demo-only banner present" },
  { ok: true, label: "No non-essential cookies (no banner needed)" },
  { ok: true, label: "German copy reviewed via pencil edits" },
  { ok: false, label: "Brand logo uploaded" },
];

export default function DeployClient({ project }: { project: Project }) {
  const [stage, setStage] = useState<DealStatus>(project.status);
  const [saving, setSaving] = useState(false);
  const [subdomain, setSubdomain] = useState<string | null>(project.subdomain ?? null);
  const [deploying, setDeploying] = useState(false);
  const isLive = stage !== "draft" && !!subdomain;
  const siteUrl = `/api/projects/${project.id}/site`;

  async function deploy() {
    setDeploying(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/deploy`, { method: "POST" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setSubdomain(data.subdomain);
      setStage((s) => (s === "draft" ? "live" : s));
    } catch {
      // keep current state on failure
    } finally {
      setDeploying(false);
    }
  }

  async function teardown() {
    if (!confirm("Tear down the demo subdomain? The live URL will stop working.")) return;
    setDeploying(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/deploy`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setSubdomain(null);
      setStage("draft");
    } catch {
    } finally {
      setDeploying(false);
    }
  }

  async function changeStage(next: DealStatus) {
    const prev = stage;
    setStage(next); // optimistic
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setStage(prev); // revert on failure
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen">
      <TopBar title={`Deploy: ${project.businessName}`} backHref={`/editor?id=${project.id}`} />
      <main className="max-w-7xl mx-auto px-10 py-6 grid grid-cols-[1fr_380px] gap-6">
        {/* Left — deploy config */}
        <Card className="p-7 space-y-5">
          <div>
            <h2 className="text-lg font-bold">Deploy to a demo subdomain</h2>
            <p className="text-[13px] text-muted-foreground">
              Goes live on Vercel under your wildcard domain. Use it in the pitch; tear it down anytime.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-muted-foreground">Subdomain</label>
            <div className="flex items-center justify-between rounded bg-background border border-border px-3.5 h-[46px]">
              <span className="font-semibold text-sm">{subdomain || `${project.id}.deine-domain.de`}</span>
              {isLive && <span className="text-xs font-bold text-accent">● live</span>}
            </div>
          </div>

          <div className={`flex items-center gap-2 rounded px-3.5 py-3 ${isLive ? "bg-success-soft" : "bg-surface-muted"}`}>
            <span className={`text-xs font-bold ${isLive ? "text-accent-soft-foreground" : "text-muted-foreground"}`}>
              {isLive ? "● LIVE" : "○ Not deployed"}
            </span>
            <span className="text-xs text-muted-foreground">
              {isLive ? "Generated HTML served on demand" : "Deploy to generate the static site"}
            </span>
          </div>

          <div className="flex gap-2.5">
            <Button variant="primary" onClick={deploy} disabled={deploying}>
              {deploying ? "Deploying…" : isLive ? "🚀 Redeploy" : "🚀 Deploy"}
            </Button>
            <a href={siteUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="ghost">👁 Open generated site ↗</Button>
            </a>
            {isLive && (
              <Button variant="danger" onClick={teardown} disabled={deploying}>🗑 Tear down</Button>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground -mt-1">
            “Open generated site” shows the live HTML + CSS rendered from this project’s sections.
          </p>

          <hr className="border-border" />
          <h3 className="font-semibold text-sm">Demo checklist</h3>
          <ul className="space-y-1.5">
            {CHECKLIST.map((c) => (
              <li key={c.label} className="flex items-center gap-2 text-xs">
                <span className={`font-bold ${c.ok ? "text-accent" : "text-muted-foreground"}`}>{c.ok ? "✓" : "○"}</span>
                <span className={c.ok ? "" : "text-muted-foreground"}>{c.label}</span>
              </li>
            ))}
          </ul>
        </Card>

        {/* Right — deal tracker */}
        <Card className="p-6 space-y-3.5 h-fit">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base">Deal status</h3>
              <p className="text-xs text-muted-foreground">Drives whether the WP button unlocks.</p>
            </div>
            {saving && <span className="text-[11px] text-muted-foreground">Saving…</span>}
          </div>
          {DEAL_STAGES.map((s) => {
            const active = stage === s.key;
            return (
              <button
                key={s.key}
                onClick={() => changeStage(s.key)}
                className={`w-full flex items-center gap-2.5 rounded px-3.5 h-[46px] border text-left transition-colors ${
                  active ? "border-accent border-2 bg-accent-soft" : "border-border bg-background hover:bg-surface-muted"
                }`}
              >
                <span className={`h-3.5 w-3.5 rounded-full ${active ? "bg-accent" : "bg-surface-muted"}`} />
                <span className={`text-[13px] ${active ? "font-semibold" : "text-muted-foreground"}`}>{s.label}</span>
              </button>
            );
          })}
          <hr className="border-border" />
          <h4 className="font-semibold text-[13px]">Notes</h4>
          <textarea
            className="w-full h-28 rounded bg-background border border-border p-3 text-[11px] text-muted-foreground resize-none focus:outline-none focus:border-accent"
            placeholder="Pitch notes…"
          />
        </Card>
      </main>
    </div>
  );
}
