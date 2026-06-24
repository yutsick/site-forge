"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { TopBar, Button } from "@/app/components/ui";
import { FontLoader } from "@/app/components/FontLoader";
import { BLOCKS, BLOCK_LABEL, defaultFields, contrastColor, FONTS, type Project, type Section, type SectionType } from "@/app/lib/data";
import { t } from "@/app/lib/i18n";

const GENERATABLE: SectionType[] = ["hero", "services", "about", "testimonials", "pricing", "faq", "cta"];
const IMAGE_BLOCKS: SectionType[] = ["hero", "about", "gallery", "team", "services"];
const FILLABLE: SectionType[] = Array.from(new Set([...GENERATABLE, ...IMAGE_BLOCKS]));

// Stock-photo search term per vertical (English — better stock results).
const VERTICAL_QUERY: Record<string, string> = {
  restaurant: "restaurant food",
  salon: "hair salon",
  physio: "physiotherapy clinic",
  handwerk: "craftsman workshop",
  service: "modern office business",
};

type Ops = {
  patchFields: (id: string, partial: Record<string, any>) => void;
  patchItem: (id: string, key: string, idx: number, partial: Record<string, any>) => void;
  addItem: (id: string, key: string, item: any) => void;
  removeItem: (id: string, key: string, idx: number) => void;
};

export default function EditorClient({ project }: { project: Project }) {
  const [sections, setSections] = useState<Section[]>(project.sections);
  const [brand, setBrand] = useState(project.brand);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [showWpDialog, setShowWpDialog] = useState(false);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const dealWon = project.status === "won";

  async function fetchText(s: Section): Promise<Record<string, any>> {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        blockType: s.type,
        context: { businessName: project.businessName, city: project.city, vertical: project.vertical, language: project.language, description: project.description },
        currentFields: s.fields,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Text generation failed");
    return data.fields || {};
  }

  async function fetchImages(s: Section): Promise<string[]> {
    const base = VERTICAL_QUERY[project.vertical] || project.businessName || "business";
    let count = 1;
    let query = base;
    let orientation = "landscape";
    if (s.type === "gallery") count = s.fields.images?.length || 4;
    else if (s.type === "services") count = s.fields.items?.length || 3;
    else if (s.type === "team") { count = s.fields.members?.length || 2; query = "professional business portrait"; orientation = "squarish"; }
    const res = await fetch(`/api/images?query=${encodeURIComponent(query)}&count=${count}&orientation=${orientation}`);
    if (!res.ok) return [];
    const d = await res.json();
    return d.images || [];
  }

  // Apply fetched image URLs onto a block's (possibly text-updated) fields.
  function applyImages(fields: Record<string, any>, type: SectionType, images: string[]): Record<string, any> {
    if (images.length === 0) return {};
    const pick = (i: number) => images[i % images.length];
    switch (type) {
      case "hero": return { image: { ...(fields.image || {}), url: pick(0), source: "stock" } };
      case "about": return { image: { ...(fields.image || {}), url: pick(0) } };
      case "gallery": return { images: (fields.images || []).map((im: any, i: number) => ({ ...im, url: pick(i) })) };
      case "services": return { items: (fields.items || []).map((it: any, i: number) => ({ ...it, image: pick(i) })) };
      case "team": return { members: (fields.members || []).map((m: any, i: number) => ({ ...m, image: pick(i) })) };
      default: return {};
    }
  }

  async function generateBlock(s: Section) {
    setGeneratingId(s.id);
    try {
      const [textSettled, imagesSettled] = await Promise.allSettled([
        GENERATABLE.includes(s.type) ? fetchText(s) : Promise.resolve<Record<string, any>>({}),
        IMAGE_BLOCKS.includes(s.type) ? fetchImages(s) : Promise.resolve<string[]>([]),
      ]);
      const textFields = textSettled.status === "fulfilled" ? textSettled.value : {};
      const images = imagesSettled.status === "fulfilled" ? imagesSettled.value : [];

      setSections((prev) =>
        prev.map((x) => {
          if (x.id !== s.id) return x;
          let fields = { ...x.fields, ...textFields };
          fields = { ...fields, ...applyImages(fields, x.type, images) };
          return { ...x, fields };
        })
      );

      // Only surface an error if NOTHING got applied (e.g. text failed AND no images).
      if (textSettled.status === "rejected" && images.length === 0) {
        const reason = textSettled.reason;
        alert(reason instanceof Error ? reason.message : "Generation failed");
      }
    } finally {
      setGeneratingId(null);
    }
  }

  // --- Autosave to DB (debounced) + localStorage backup -------------------
  const firstRender = useRef(true);
  useEffect(() => {
    try {
      localStorage.setItem(`siteforge:editor:${project.id}`, JSON.stringify({ sections, brand }));
    } catch {}
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setSaveState("saving");
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/projects/${project.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ brand, sections: sections.map((s) => ({ type: s.type, fields: s.fields })) }),
        });
        setSaveState(res.ok ? "saved" : "error");
      } catch {
        setSaveState("error");
      }
    }, 700);
    return () => clearTimeout(t);
  }, [sections, brand, project.id]);

  // --- Field mutators -----------------------------------------------------
  const ops: Ops = {
    patchFields: (id, partial) =>
      setSections((prev) => prev.map((s) => (s.id === id ? { ...s, fields: { ...s.fields, ...partial } } : s))),
    patchItem: (id, key, idx, partial) =>
      setSections((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s;
          const arr = [...(s.fields[key] ?? [])];
          arr[idx] = { ...arr[idx], ...partial };
          return { ...s, fields: { ...s.fields, [key]: arr } };
        })
      ),
    addItem: (id, key, item) =>
      setSections((prev) => prev.map((s) => (s.id === id ? { ...s, fields: { ...s.fields, [key]: [...(s.fields[key] ?? []), item] } } : s))),
    removeItem: (id, key, idx) =>
      setSections((prev) =>
        prev.map((s) => (s.id === id ? { ...s, fields: { ...s.fields, [key]: (s.fields[key] ?? []).filter((_: any, i: number) => i !== idx) } } : s))
      ),
  };

  // --- Block mutators -----------------------------------------------------
  function addBlock(type: SectionType, atIndex: number) {
    const block: Section = { id: crypto.randomUUID(), type, fields: defaultFields(type, project.language) };
    setSections((prev) => {
      const copy = [...prev];
      copy.splice(atIndex, 0, block);
      return copy;
    });
    setSelectedId(block.id);
  }
  function moveBlock(id: string, atIndex: number) {
    setSections((prev) => {
      const from = prev.findIndex((s) => s.id === id);
      if (from === -1) return prev;
      const copy = [...prev];
      const [item] = copy.splice(from, 1);
      const idx = from < atIndex ? atIndex - 1 : atIndex;
      copy.splice(Math.max(1, idx), 0, item); // never before the demo banner (index 0)
      return copy;
    });
  }
  function removeBlock(id: string) {
    setSections((prev) => prev.filter((s) => s.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
  }
  function duplicateBlock(id: string) {
    setSections((prev) => {
      const i = prev.findIndex((s) => s.id === id);
      if (i === -1) return prev;
      const clone: Section = { id: crypto.randomUUID(), type: prev[i].type, fields: JSON.parse(JSON.stringify(prev[i].fields)) };
      const copy = [...prev];
      copy.splice(i + 1, 0, clone);
      return copy;
    });
  }

  function handleDrop(atIndex: number, e: React.DragEvent) {
    e.preventDefault();
    setDragOver(null);
    let payload: any;
    try {
      payload = JSON.parse(e.dataTransfer.getData("text/plain"));
    } catch {
      return;
    }
    if (payload?.kind === "new") addBlock(payload.type, atIndex);
    else if (payload?.kind === "move") moveBlock(payload.id, atIndex);
  }

  return (
    <div className="min-h-screen">
      <FontLoader families={[brand.headingFont, brand.bodyFont]} />
      <TopBar title={`Editing: ${project.businessName}`} backHref="/dashboard" />
      <main className="max-w-[1500px] mx-auto px-6 py-6 grid grid-cols-[180px_1fr_330px] gap-5">
        {/* LEFT — block palette */}
        <Palette />

        {/* CENTER — live, editable preview */}
        <div className="rounded-lg border border-border overflow-hidden bg-surface shadow-card self-start">
          <PreviewSite
            sections={sections}
            brand={brand}
            template={project.template}
            language={project.language}
            selectedId={selectedId}
            onSelect={setSelectedId}
            ops={ops}
            dragOver={dragOver}
            setDragOver={setDragOver}
            onDrop={handleDrop}
            onMoveStart={(id, e) => e.dataTransfer.setData("text/plain", JSON.stringify({ kind: "move", id }))}
            onDuplicate={duplicateBlock}
            onRemove={removeBlock}
            onGenerate={generateBlock}
            generatingId={generatingId}
          />
        </div>

        {/* RIGHT — inspector */}
        <aside className="rounded-lg border border-border bg-surface shadow-card p-5 space-y-4 h-fit sticky top-20">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-[15px]">Inspector</h3>
            <SaveBadge state={saveState} />
          </div>
          <p className="text-xs text-muted-foreground">
            Drag blocks from the left into the page. Click any text to edit it. Hover a block for move / duplicate / delete.
          </p>

          <hr className="border-border" />
          <BrandPanel brand={brand} setBrand={setBrand} />

          <hr className="border-border" />
          <Link href={`/deploy?id=${project.id}`} className="block">
            <Button variant="primary" className="w-full">🚀 Deploy / Manage subdomain</Button>
          </Link>
          <p className="text-[11px] text-muted-foreground -mt-2">{project.subdomain || `${project.id}.deine-domain.de`}</p>

          <hr className="border-border" />
          <div className="rounded bg-surface-muted p-3.5 space-y-2">
            <div className="text-[11px] font-semibold text-locked">{dealWon ? "✅ Deal won — unlocked" : "🔒 Post-deal action"}</div>
            <button
              disabled={!dealWon}
              onClick={() => dealWon && setShowWpDialog(true)}
              className={`w-full rounded h-16 flex flex-col items-center justify-center gap-0.5 font-bold text-base transition-colors ${
                dealWon ? "bg-accent text-white hover:bg-accent-hover" : "bg-locked text-white cursor-not-allowed"
              }`}
            >
              Create WP Tailwind Theme
              <span className="text-[10px] font-normal opacity-90">{dealWon ? "Generates SCF classic theme" : "Unlocks when deal marked WON"}</span>
            </button>
            <p className="text-[10px] text-muted-foreground">Requires 2 confirmations · burns AI tokens · generates SCF theme</p>
          </div>
        </aside>
      </main>

      {showWpDialog && <WpConfirmDialog onClose={() => setShowWpDialog(false)} />}
    </div>
  );
}

// ---- Block palette (left rail) ----------------------------------------------
function Palette() {
  return (
    <aside className="space-y-2 h-fit sticky top-20">
      <h3 className="font-bold text-[13px] px-1">Blocks</h3>
      <p className="text-[11px] text-muted-foreground px-1 -mt-1">Drag into the page</p>
      <div className="space-y-1.5">
        {BLOCKS.map((b) => (
          <div
            key={b.type}
            draggable
            onDragStart={(e) => e.dataTransfer.setData("text/plain", JSON.stringify({ kind: "new", type: b.type }))}
            className="flex items-center gap-2 rounded border border-border bg-surface px-2.5 py-2 text-xs font-medium cursor-grab active:cursor-grabbing hover:border-accent hover:bg-surface-muted select-none"
            title={`Drag “${b.label}” into the page`}
          >
            <span className="text-sm">{b.icon}</span>
            {b.label}
          </div>
        ))}
      </div>
    </aside>
  );
}

function SaveBadge({ state }: { state: "idle" | "saving" | "saved" | "error" }) {
  if (state === "idle") return null;
  const map = {
    saving: { t: "Saving…", c: "text-muted-foreground" },
    saved: { t: "Saved ✓", c: "text-accent" },
    error: { t: "Save failed", c: "text-danger" },
  } as const;
  const { t, c } = map[state];
  return <span className={`text-[11px] font-medium ${c}`}>{t}</span>;
}

// ---- Data-driven, editable preview ------------------------------------------
function PreviewSite({
  sections,
  brand,
  template,
  language,
  selectedId,
  onSelect,
  ops,
  dragOver,
  setDragOver,
  onDrop,
  onMoveStart,
  onDuplicate,
  onRemove,
  onGenerate,
  generatingId,
}: {
  sections: Section[];
  brand: Project["brand"];
  template: Project["template"];
  language: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  ops: Ops;
  dragOver: number | null;
  setDragOver: (i: number | null) => void;
  onDrop: (atIndex: number, e: React.DragEvent) => void;
  onMoveStart: (id: string, e: React.DragEvent) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
  onGenerate: (s: Section) => void;
  generatingId: string | null;
}) {
  const body = brand.bodyFont;

  function DropZone({ index }: { index: number }) {
    const active = dragOver === index;
    return (
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(index); }}
        onDragLeave={() => setDragOver(null)}
        onDrop={(e) => onDrop(index, e)}
        className={`transition-all ${active ? "h-10 bg-accent-soft border-2 border-dashed border-accent" : "h-2"}`}
      />
    );
  }

  return (
    <div style={{ fontFamily: body }}>
      <style>{`
        .ie:empty::before{content:attr(data-ph);opacity:.5}
        .ie{outline:none;cursor:text;border-radius:3px}
        .ie:hover{box-shadow:0 0 0 1px rgba(0,0,0,.12)}
        .ie:focus{box-shadow:0 0 0 2px #10b981}
      `}</style>
      {sections.map((s, i) => {
        if (s.type === "demo-notice") {
          return (
            <div key={s.id} className="h-[30px] bg-warning flex items-center justify-center text-[11px] font-semibold text-[#3f2d05]">
              ⚠ {s.fields.text}
            </div>
          );
        }
        return (
          <div key={s.id}>
            <DropZone index={i} />
            <BlockShell
              selected={s.id === selectedId}
              label={BLOCK_LABEL[s.type] ?? s.type}
              onSelect={() => onSelect(s.id)}
              onMoveStart={(e) => onMoveStart(s.id, e)}
              onDuplicate={() => onDuplicate(s.id)}
              onRemove={() => onRemove(s.id)}
              onGenerate={FILLABLE.includes(s.type) ? () => onGenerate(s) : undefined}
              generating={generatingId === s.id}
            >
              <BlockView section={s} brand={brand} template={template} language={language} ops={ops} />
            </BlockShell>
          </div>
        );
      })}
      <DropZone index={sections.length} />
    </div>
  );
}

// Wraps a block: hover toolbar (drag handle / duplicate / delete) + selection ring.
function BlockShell({
  children,
  selected,
  label,
  onSelect,
  onMoveStart,
  onDuplicate,
  onRemove,
  onGenerate,
  generating,
}: {
  children: React.ReactNode;
  selected: boolean;
  label: string;
  onSelect: () => void;
  onMoveStart: (e: React.DragEvent) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onGenerate?: () => void;
  generating?: boolean;
}) {
  return (
    <div onClick={onSelect} className={`relative group ${selected ? "ring-2 ring-accent ring-inset" : ""}`}>
      <div className="absolute top-2 right-2 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <span className="rounded bg-foreground/80 text-white text-[10px] px-1.5 py-0.5">{label}</span>
        {onGenerate && (
          <button
            onClick={(e) => { e.stopPropagation(); if (!generating) onGenerate(); }}
            disabled={generating}
            title="Generate text with AI"
            className="h-6 rounded-full bg-accent text-white text-[11px] font-medium px-2 flex items-center gap-1 disabled:opacity-60"
          >
            {generating ? "⏳" : "✨"} {generating ? "…" : "AI"}
          </button>
        )}
        <button
          draggable
          onDragStart={(e) => { e.stopPropagation(); onMoveStart(e); }}
          onClick={(e) => e.stopPropagation()}
          title="Drag to reorder"
          className="h-6 w-6 rounded-full bg-surface border border-border flex items-center justify-center text-xs cursor-grab active:cursor-grabbing"
        >⠿</button>
        <button onClick={(e) => { e.stopPropagation(); onDuplicate(); }} title="Duplicate" className="h-6 w-6 rounded-full bg-surface border border-border flex items-center justify-center text-xs">⧉</button>
        <button onClick={(e) => { e.stopPropagation(); onRemove(); }} title="Delete" className="h-6 w-6 rounded-full bg-surface border border-danger text-danger flex items-center justify-center text-xs">✕</button>
      </div>
      {children}
    </div>
  );
}

// ---- Per-block rendering (inline-editable) ----------------------------------
function BlockView({ section: s, brand, template, language, ops }: { section: Section; brand: Project["brand"]; template: Project["template"]; language: string; ops: Ops }) {
  const heading = brand.headingFont;
  const onSecondary = contrastColor(brand.secondary);
  const onPrimary = contrastColor(brand.primary);
  const f = s.fields;

  async function uploadTo(cb: (url: string) => void, file?: File | null) {
    if (file) cb(await fileToDataUrl(file));
  }

  if (s.type === "hero") {
    const text = (
      <>
        {brand.logoUrl && <img src={brand.logoUrl} alt="logo" className="h-10 mb-2 object-contain self-start" />}
        <Inline as="h1" className="text-2xl font-bold" style={{ fontFamily: heading, color: onSecondary }} value={f.headline ?? ""} placeholder="Your headline" onCommit={(v) => ops.patchFields(s.id, { headline: v })} />
        <Inline as="p" className="text-sm" style={{ color: onSecondary, opacity: 0.85 }} value={f.subtext ?? ""} placeholder="Your subtext goes here." onCommit={(v) => ops.patchFields(s.id, { subtext: v })} />
        <Inline as="span" className="rounded px-4 py-2.5 text-sm font-semibold mt-1 self-start" style={{ backgroundColor: brand.primary, color: onPrimary }} value={f.cta ?? ""} placeholder="Call to action" onCommit={(v) => ops.patchFields(s.id, { cta: v })} />
      </>
    );
    if (template === "modern") {
      return (
        <div className="grid grid-cols-2 items-stretch" style={{ backgroundColor: brand.secondary }}>
          <div className="px-12 py-14 flex flex-col gap-3 justify-center text-left">{text}</div>
          <ImageSlot className="min-h-[240px]" url={f.image?.url} fallback={`linear-gradient(135deg, ${brand.primary}, ${brand.secondary})`} onFile={(file) => uploadTo((url) => ops.patchFields(s.id, { image: { url, source: "upload" } }), file)} />
        </div>
      );
    }
    return <div className="px-20 py-14 flex flex-col items-center text-center gap-3" style={{ backgroundColor: brand.secondary }}>{text}</div>;
  }

  if (s.type === "services") {
    const items: any[] = f.items ?? [];
    return (
      <div className="bg-surface px-8 py-6 flex flex-wrap gap-4 justify-center">
        {items.map((it, i) => (
          <div key={i} className="relative flex-1 min-w-[200px] max-w-[230px] rounded bg-background p-4 space-y-2">
            <ItemRemove onClick={() => ops.removeItem(s.id, "items", i)} />
            <ImageSlot className="h-10 w-10 rounded" url={it.image} fallbackColor={brand.primary} onFile={(file) => uploadTo((url) => ops.patchItem(s.id, "items", i, { image: url }), file)} />
            <Inline as="div" className="font-semibold text-sm" style={{ fontFamily: heading }} value={it.title ?? ""} placeholder={`Service ${i + 1}`} onCommit={(v) => ops.patchItem(s.id, "items", i, { title: v })} />
            <Inline as="div" className="text-[11px] text-muted-foreground" value={it.text ?? ""} placeholder="Short description…" onCommit={(v) => ops.patchItem(s.id, "items", i, { text: v })} />
          </div>
        ))}
        <AddItem label="+ Leistung" onClick={() => ops.addItem(s.id, "items", { title: "", text: "" })} />
      </div>
    );
  }

  if (s.type === "about") {
    return (
      <div className="bg-background px-8 py-10 grid grid-cols-2 gap-6 items-center">
        <div className="space-y-2">
          <Inline as="h2" className="text-xl font-bold" style={{ fontFamily: heading }} value={f.heading ?? ""} placeholder="Über uns" onCommit={(v) => ops.patchFields(s.id, { heading: v })} />
          <Inline as="p" className="text-sm text-muted-foreground" value={f.text ?? ""} placeholder="Erzählen Sie etwas über das Unternehmen…" onCommit={(v) => ops.patchFields(s.id, { text: v })} />
        </div>
        <ImageSlot className="h-44 rounded-lg" url={f.image?.url} onFile={(file) => uploadTo((url) => ops.patchFields(s.id, { image: { url } }), file)} />
      </div>
    );
  }

  if (s.type === "gallery") {
    const images: any[] = f.images ?? [];
    return (
      <div className="bg-background px-5 py-5 flex flex-wrap gap-2.5 justify-center">
        {images.map((img, i) => (
          <div key={i} className="relative h-28 flex-1 min-w-[150px] max-w-[185px]">
            <ItemRemove onClick={() => ops.removeItem(s.id, "images", i)} />
            <ImageSlot className="h-full w-full rounded" url={img?.url} onFile={(file) => uploadTo((url) => ops.patchItem(s.id, "images", i, { url }), file)} />
          </div>
        ))}
        <AddItem label="+ Bild" onClick={() => ops.addItem(s.id, "images", { source: "upload" })} />
      </div>
    );
  }

  if (s.type === "team") {
    const members: any[] = f.members ?? [];
    return (
      <div className="bg-surface px-8 py-8 space-y-4">
        <Inline as="h2" className="text-xl font-bold text-center" style={{ fontFamily: heading }} value={f.heading ?? ""} placeholder="Unser Team" onCommit={(v) => ops.patchFields(s.id, { heading: v })} />
        <div className="flex flex-wrap gap-5 justify-center">
          {members.map((m, i) => (
            <div key={i} className="relative w-[150px] text-center space-y-1.5">
              <ItemRemove onClick={() => ops.removeItem(s.id, "members", i)} />
              <ImageSlot className="h-20 w-20 rounded-full mx-auto" url={m.image} onFile={(file) => uploadTo((url) => ops.patchItem(s.id, "members", i, { image: url }), file)} />
              <Inline as="div" className="font-semibold text-sm" value={m.name ?? ""} placeholder="Name" onCommit={(v) => ops.patchItem(s.id, "members", i, { name: v })} />
              <Inline as="div" className="text-[11px] text-muted-foreground" value={m.role ?? ""} placeholder="Position" onCommit={(v) => ops.patchItem(s.id, "members", i, { role: v })} />
            </div>
          ))}
          <AddItem label="+ Mitglied" onClick={() => ops.addItem(s.id, "members", { name: "", role: "", image: "" })} />
        </div>
      </div>
    );
  }

  if (s.type === "testimonials") {
    const items: any[] = f.items ?? [];
    return (
      <div className="bg-background px-8 py-8 space-y-4">
        <Inline as="h2" className="text-xl font-bold text-center" style={{ fontFamily: heading }} value={f.heading ?? ""} placeholder="Kundenstimmen" onCommit={(v) => ops.patchFields(s.id, { heading: v })} />
        <div className="flex flex-wrap gap-4 justify-center">
          {items.map((it, i) => (
            <div key={i} className="relative flex-1 min-w-[220px] max-w-[300px] rounded bg-surface p-4 space-y-2">
              <ItemRemove onClick={() => ops.removeItem(s.id, "items", i)} />
              <Inline as="p" className="text-sm italic" value={it.quote ?? ""} placeholder="„Tolle Arbeit…“" onCommit={(v) => ops.patchItem(s.id, "items", i, { quote: v })} />
              <Inline as="div" className="text-[11px] font-semibold text-muted-foreground" value={it.author ?? ""} placeholder="— Kunde" onCommit={(v) => ops.patchItem(s.id, "items", i, { author: v })} />
            </div>
          ))}
          <AddItem label="+ Stimme" onClick={() => ops.addItem(s.id, "items", { quote: "", author: "" })} />
        </div>
      </div>
    );
  }

  if (s.type === "pricing") {
    const items: any[] = f.items ?? [];
    return (
      <div className="bg-surface px-8 py-8 space-y-4">
        <Inline as="h2" className="text-xl font-bold text-center" style={{ fontFamily: heading }} value={f.heading ?? ""} placeholder="Preise" onCommit={(v) => ops.patchFields(s.id, { heading: v })} />
        <div className="flex flex-wrap gap-4 justify-center">
          {items.map((it, i) => (
            <div key={i} className="relative flex-1 min-w-[200px] max-w-[240px] rounded border border-border bg-background p-4 space-y-1.5 text-center">
              <ItemRemove onClick={() => ops.removeItem(s.id, "items", i)} />
              <Inline as="div" className="font-semibold text-sm" value={it.title ?? ""} placeholder="Leistung" onCommit={(v) => ops.patchItem(s.id, "items", i, { title: v })} />
              <Inline as="div" className="text-2xl font-bold" style={{ color: brand.primary, fontFamily: heading }} value={it.price ?? ""} placeholder="€99" onCommit={(v) => ops.patchItem(s.id, "items", i, { price: v })} />
              <Inline as="div" className="text-[11px] text-muted-foreground" value={it.desc ?? ""} placeholder="Beschreibung" onCommit={(v) => ops.patchItem(s.id, "items", i, { desc: v })} />
            </div>
          ))}
          <AddItem label="+ Preis" onClick={() => ops.addItem(s.id, "items", { title: "", price: "", desc: "" })} />
        </div>
      </div>
    );
  }

  if (s.type === "hours") {
    const rows: any[] = f.rows ?? [];
    return (
      <div className="bg-background px-8 py-8 max-w-md mx-auto space-y-3">
        <Inline as="h2" className="text-xl font-bold text-center" style={{ fontFamily: heading }} value={f.heading ?? ""} placeholder="Öffnungszeiten" onCommit={(v) => ops.patchFields(s.id, { heading: v })} />
        <div className="space-y-1.5">
          {rows.map((r, i) => (
            <div key={i} className="relative flex items-center justify-between border-b border-border py-1.5">
              <ItemRemove onClick={() => ops.removeItem(s.id, "rows", i)} />
              <Inline as="span" className="text-sm font-medium" value={r.day ?? ""} placeholder="Mo–Fr" onCommit={(v) => ops.patchItem(s.id, "rows", i, { day: v })} />
              <Inline as="span" className="text-sm text-muted-foreground" value={r.time ?? ""} placeholder="09:00 – 18:00" onCommit={(v) => ops.patchItem(s.id, "rows", i, { time: v })} />
            </div>
          ))}
        </div>
        <AddItem label="+ Zeile" onClick={() => ops.addItem(s.id, "rows", { day: "", time: "" })} />
      </div>
    );
  }

  if (s.type === "faq") {
    const items: any[] = f.items ?? [];
    return (
      <div className="bg-surface px-8 py-8 max-w-2xl mx-auto space-y-4">
        <Inline as="h2" className="text-xl font-bold text-center" style={{ fontFamily: heading }} value={f.heading ?? ""} placeholder="Häufige Fragen" onCommit={(v) => ops.patchFields(s.id, { heading: v })} />
        <div className="space-y-2.5">
          {items.map((it, i) => (
            <div key={i} className="relative rounded bg-background p-3.5 space-y-1">
              <ItemRemove onClick={() => ops.removeItem(s.id, "items", i)} />
              <Inline as="div" className="font-semibold text-sm" value={it.q ?? ""} placeholder="Frage?" onCommit={(v) => ops.patchItem(s.id, "items", i, { q: v })} />
              <Inline as="div" className="text-[12px] text-muted-foreground" value={it.a ?? ""} placeholder="Antwort…" onCommit={(v) => ops.patchItem(s.id, "items", i, { a: v })} />
            </div>
          ))}
        </div>
        <AddItem label="+ Frage" onClick={() => ops.addItem(s.id, "items", { q: "", a: "" })} />
      </div>
    );
  }

  if (s.type === "cta") {
    return (
      <div className="px-8 py-12 flex flex-col items-center text-center gap-3" style={{ backgroundColor: brand.primary }}>
        <Inline as="h2" className="text-2xl font-bold" style={{ fontFamily: heading, color: onPrimary }} value={f.heading ?? ""} placeholder="Bereit loszulegen?" onCommit={(v) => ops.patchFields(s.id, { heading: v })} />
        <Inline as="p" className="text-sm" style={{ color: onPrimary, opacity: 0.9 }} value={f.text ?? ""} placeholder="Kurzer Satz, der zur Aktion motiviert." onCommit={(v) => ops.patchFields(s.id, { text: v })} />
        <Inline as="span" className="rounded px-5 py-2.5 text-sm font-semibold mt-1" style={{ backgroundColor: onPrimary, color: brand.primary }} value={f.cta ?? ""} placeholder="Jetzt anfragen" onCommit={(v) => ops.patchFields(s.id, { cta: v })} />
      </div>
    );
  }

  if (s.type === "contact") {
    return (
      <div className="bg-surface px-8 py-6 text-center space-y-1">
        <div className="font-semibold text-sm" style={{ fontFamily: heading }}>{t(language).contact}</div>
        <Inline as="div" className="text-xs text-muted-foreground" value={f.email ?? ""} placeholder="email@example.de" onCommit={(v) => ops.patchFields(s.id, { email: v })} />
        <Inline as="div" className="text-xs text-muted-foreground" value={f.phone ?? ""} placeholder="+49 …" onCommit={(v) => ops.patchFields(s.id, { phone: v })} />
        <Inline as="div" className="text-xs text-muted-foreground" value={f.address ?? ""} placeholder="Adresse" onCommit={(v) => ops.patchFields(s.id, { address: v })} />
      </div>
    );
  }

  return null;
}

// ---- Small building blocks --------------------------------------------------
function ImageSlot({
  url,
  className = "",
  fallback,
  fallbackColor,
  onFile,
}: {
  url?: string;
  className?: string;
  fallback?: string;
  fallbackColor?: string;
  onFile: (file?: File | null) => void;
}) {
  const style: React.CSSProperties = url
    ? { backgroundImage: `url('${url}')`, backgroundSize: "cover", backgroundPosition: "center" }
    : fallback
    ? { background: fallback }
    : fallbackColor
    ? { backgroundColor: fallbackColor, opacity: 0.15 }
    : {};
  return (
    <label
      className={`block cursor-pointer overflow-hidden bg-surface-muted flex items-center justify-center text-[10px] text-muted-foreground hover:opacity-90 ${className}`}
      style={style}
      onClick={(e) => e.stopPropagation()}
    >
      {!url && !fallbackColor && "+ Bild"}
      <input type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
    </label>
  );
}

function ItemRemove({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      title="Remove"
      className="absolute -top-2 -right-2 z-10 h-5 w-5 rounded-full bg-surface border border-danger text-danger text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
    >✕</button>
  );
}

function AddItem({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className="self-center rounded border border-dashed border-accent text-accent text-xs font-medium px-3 py-2 hover:bg-accent-soft"
    >{label}</button>
  );
}

// Inline-editable text. Uncontrolled; commits on blur so the cursor never jumps.
function Inline({
  as = "span",
  value,
  onCommit,
  placeholder,
  className = "",
  style,
}: {
  as?: any;
  value: string;
  onCommit: (v: string) => void;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const Tag = as;
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && document.activeElement !== el && el.textContent !== value) el.textContent = value;
  }, [value]);
  return (
    <Tag
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      data-ph={placeholder}
      className={`ie ${className}`}
      style={style}
      onMouseDown={(e: React.MouseEvent) => e.stopPropagation()}
      onClick={(e: React.MouseEvent) => e.stopPropagation()}
      onBlur={(e: React.FocusEvent<HTMLElement>) => {
        const t = e.currentTarget.textContent ?? "";
        if (t !== value) onCommit(t);
      }}
    />
  );
}

// ---- Brand panel ------------------------------------------------------------
function BrandPanel({ brand, setBrand }: { brand: Project["brand"]; setBrand: (b: Project["brand"]) => void }) {
  async function onLogo(file: File) {
    setBrand({ ...brand, logoUrl: await fileToDataUrl(file) });
  }
  return (
    <div className="space-y-3">
      <h4 className="font-semibold text-sm">Brand</h4>
      <div className="flex gap-2">
        <ColorInput label="Primary" value={brand.primary} onChange={(v) => setBrand({ ...brand, primary: v })} />
        <ColorInput label="Secondary" value={brand.secondary} onChange={(v) => setBrand({ ...brand, secondary: v })} />
      </div>
      <FontSelect label="Heading font" value={brand.headingFont} onChange={(v) => setBrand({ ...brand, headingFont: v })} />
      <FontSelect label="Body font" value={brand.bodyFont} onChange={(v) => setBrand({ ...brand, bodyFont: v })} />
      <div className="space-y-1">
        <label className="block text-xs font-medium text-muted-foreground">Logo</label>
        {brand.logoUrl ? (
          <div className="flex items-center gap-2">
            <img src={brand.logoUrl} alt="logo" className="h-9 w-9 rounded object-contain bg-surface-muted" />
            <button onClick={() => setBrand({ ...brand, logoUrl: undefined })} className="text-xs text-danger">Remove</button>
          </div>
        ) : (
          <label className="block w-full h-14 rounded border border-dashed border-border bg-surface-muted flex items-center justify-center text-xs text-muted-foreground cursor-pointer hover:bg-border/40">
            Upload PNG / SVG
            <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) onLogo(file); }} />
          </label>
        )}
      </div>
    </div>
  );
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1 flex-1">
      <label className="block text-xs font-medium text-muted-foreground">{label}</label>
      <div className="flex items-center gap-2 rounded bg-background border border-border px-2 h-9">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-5 w-5 rounded cursor-pointer border-0 bg-transparent" />
        <span className="text-xs font-mono">{value}</span>
      </div>
    </div>
  );
}

function FontSelect({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-muted-foreground">{label}</label>
      <select value={FONTS.includes(value) ? value : ""} onChange={(e) => onChange(e.target.value)} className="w-full h-9 rounded bg-background border border-border px-2 text-sm focus:outline-none focus:border-accent">
        {!FONTS.includes(value) && <option value="">{value || "Choose a font"}</option>}
        {FONTS.map((fn) => (<option key={fn} value={fn}>{fn}</option>))}
      </select>
    </div>
  );
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ---- 2-step confirm dialog for the WP button --------------------------------
function WpConfirmDialog({ onClose }: { onClose: () => void }) {
  const [c1, setC1] = useState(false);
  const [c2, setC2] = useState(false);
  const canGenerate = c1 && c2;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 px-4" onClick={onClose}>
      <div className="bg-surface rounded-lg shadow-pop max-w-md w-full p-7 space-y-4" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold">Create WordPress theme?</h2>
        <p className="text-xs text-muted-foreground">
          This is a post-deal action. It will generate a full classic WordPress theme (Tailwind + SCF Flexible Content) from this site’s schema and consume AI tokens.
        </p>
        <Checkbox checked={c1} onChange={setC1} label="The deal is confirmed WON" />
        <Checkbox checked={c2} onChange={setC2} label="I understand this consumes AI tokens" />
        <div className="flex gap-3 pt-1">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!canGenerate} className={!canGenerate ? "opacity-40" : ""}>Generate theme</Button>
        </div>
      </div>
    </div>
  );
}

function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer select-none">
      <span onClick={() => onChange(!checked)} className={`h-[18px] w-[18px] rounded-sm border flex items-center justify-center text-[11px] text-white ${checked ? "bg-accent border-accent" : "bg-surface border-border"}`}>
        {checked && "✓"}
      </span>
      <span className="text-xs font-medium">{label}</span>
    </label>
  );
}
