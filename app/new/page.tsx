"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TopBar, Card, Button } from "@/app/components/ui";
import { FontLoader } from "@/app/components/FontLoader";
import { VERTICALS, TEMPLATES, FONTS } from "@/app/lib/data";
import { LANGUAGES } from "@/app/lib/i18n";

const STEPS = ["Business type", "Template", "Brand guide"];
const DRAFT_KEY = "siteforge:new-draft";

type Brand = { primary: string; secondary: string; headingFont: string; bodyFont: string; logoUrl?: string };

export default function NewSite() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  // Business details
  const [businessName, setBusinessName] = useState("");
  const [city, setCity] = useState("");
  const [description, setDescription] = useState(""); // captured for the future AI-copy step
  const [language, setLanguage] = useState("en"); // site language — drives all generated content

  const [vertical, setVertical] = useState("restaurant");
  const [template, setTemplate] = useState<"klassik" | "modern">("klassik");
  const [brand, setBrand] = useState<Brand>({
    primary: "#0f9d6b",
    secondary: "#1f2937",
    headingFont: "Instrument Sans",
    bodyFont: "Inter",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Draft persistence: survives refresh until the site is created -------
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.businessName) setBusinessName(d.businessName);
      if (d.city) setCity(d.city);
      if (d.description) setDescription(d.description);
      if (d.language) setLanguage(d.language);
      if (d.vertical) setVertical(d.vertical);
      if (d.template) setTemplate(d.template);
      if (d.brand) setBrand(d.brand);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ businessName, city, description, language, vertical, template, brand })
      );
    } catch {}
  }, [businessName, city, description, vertical, template, brand]);

  async function handleGenerate() {
    if (!businessName.trim() || !city.trim()) {
      setError("Business name and city are required.");
      setStep(0);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: businessName.trim(),
          city: city.trim(),
          description: description.trim(),
          language,
          vertical,
          template,
          brand,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Request failed (${res.status})`);
      }
      const project = await res.json();
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      router.push(`/editor?id=${project.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create site");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen">
      <FontLoader families={[brand.headingFont, brand.bodyFont]} />
      <TopBar title={`New Site · Step ${step + 1}`} backHref="/dashboard" />
      <main className="max-w-7xl mx-auto px-10 py-6">
        {/* Stepper */}
        <div className="flex items-center gap-3 mb-6">
          {STEPS.map((label, i) => (
            <div key={label} className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span
                  className={`h-6.5 w-6.5 h-[26px] w-[26px] rounded-full flex items-center justify-center text-xs font-semibold ${
                    i < step ? "bg-success text-white" : i === step ? "bg-accent text-white" : "bg-surface-muted text-muted-foreground"
                  }`}
                >
                  {i < step ? "✓" : i + 1}
                </span>
                <span className={`text-sm ${i === step ? "font-semibold" : i < step ? "" : "text-muted-foreground"}`}>{label}</span>
              </div>
              {i < STEPS.length - 1 && <span className="w-10 h-0.5 bg-border" />}
            </div>
          ))}
        </div>

        <Card className="p-7">
          {step === 0 && (
            <StepBusiness
              language={language}
              setLanguage={setLanguage}
              vertical={vertical}
              setVertical={setVertical}
              businessName={businessName}
              setBusinessName={setBusinessName}
              city={city}
              setCity={setCity}
              description={description}
              setDescription={setDescription}
            />
          )}
          {step === 1 && <StepTemplate vertical={vertical} template={template} setTemplate={setTemplate} brand={brand} />}
          {step === 2 && <StepBrand brand={brand} setBrand={setBrand} />}

          {error && (
            <p className="mt-5 text-sm text-danger" role="alert">
              {error}
            </p>
          )}

          <div className="flex gap-3 mt-7">
            {step > 0 ? (
              <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={submitting}>← Back</Button>
            ) : (
              <Button variant="ghost" onClick={() => router.push("/dashboard")} disabled={submitting}>Cancel</Button>
            )}
            {step < 2 ? (
              <Button variant="primary" onClick={() => setStep(step + 1)}>
                Continue → {STEPS[step + 1]}
              </Button>
            ) : (
              <Button variant="primary" onClick={handleGenerate} disabled={submitting}>
                {submitting ? "Creating…" : "✨ Generate site"}
              </Button>
            )}
          </div>
        </Card>
      </main>
    </div>
  );
}

function StepBusiness({ language, setLanguage, vertical, setVertical, businessName, setBusinessName, city, setCity, description, setDescription }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold">Step 1 — Language & business</h2>
        <p className="text-[13px] text-muted-foreground">Site language drives all generated content. Then pick a vertical.</p>
      </div>
      <div className="space-y-1.5">
        <label className="block text-xs font-medium text-muted-foreground">Site language</label>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="w-[280px] h-[42px] rounded bg-background border border-border px-3 text-sm focus:outline-none focus:border-accent"
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>{l.label}</option>
          ))}
        </select>
      </div>
      <div className="flex gap-3.5 flex-wrap">
        {VERTICALS.map((v) => (
          <button
            key={v.id}
            onClick={() => setVertical(v.id)}
            className={`w-[200px] text-left rounded-lg p-4 border transition-colors ${
              vertical === v.id ? "border-accent border-2 bg-accent-soft" : "border-border bg-surface hover:bg-surface-muted"
            }`}
          >
            <div className="text-2xl mb-1.5">{v.icon}</div>
            <div className="font-semibold text-sm">{v.label}</div>
          </button>
        ))}
      </div>
      <h3 className="font-semibold text-[15px] pt-2">Business details</h3>
      <div className="flex gap-4">
        <Field label="Business name" placeholder="z. B. Bäckerei Müller" w="w-[340px]" value={businessName} onChange={setBusinessName} />
        <Field label="City" placeholder="z. B. München" w="w-[240px]" value={city} onChange={setCity} />
      </div>
      <Field label="Short description" placeholder="Was macht das Unternehmen? (AI nutzt das für Texte)" w="w-full" value={description} onChange={setDescription} />
    </div>
  );
}

function StepTemplate({ vertical, template, setTemplate, brand }) {
  const vertLabel = VERTICALS.find((v) => v.id === vertical)?.label;
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold">Step 2 — Choose a template</h2>
        <p className="text-[13px] text-muted-foreground">
          Two layouts for “{vertLabel}”. Previews use your brand color — full content shows in the editor next.
        </p>
      </div>
      <div className="flex gap-6">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            onClick={() => setTemplate(t.id)}
            className={`flex-1 rounded-lg overflow-hidden border text-left transition-colors ${
              template === t.id ? "border-accent border-2" : "border-border hover:border-muted-foreground"
            }`}
          >
            <TemplatePreview layout={t.layout} accent={brand.primary} />
            <div className="flex items-center justify-between px-4 py-3 bg-surface">
              <div>
                <div className="font-bold text-[15px]">Template — “{t.name}”</div>
                <div className="text-[11px] text-muted-foreground">{t.tagline}</div>
              </div>
              {template === t.id && (
                <span className="rounded-full bg-accent text-white px-2.5 py-1 text-[11px] font-semibold">✓ Selected</span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// Mini browser-chrome mock of each template layout.
function TemplatePreview({ layout, accent }) {
  return (
    <div>
      <div className="h-8 bg-surface-muted flex items-center gap-1.5 px-3">
        <span className="h-2.5 w-2.5 rounded-full bg-danger" />
        <span className="h-2.5 w-2.5 rounded-full bg-warning" />
        <span className="h-2.5 w-2.5 rounded-full bg-success" />
        <span className="ml-2 h-4 flex-1 max-w-[260px] rounded-full bg-surface text-[9px] text-muted-foreground flex items-center px-2">
          demo.deine-domain.de
        </span>
      </div>
      <div className="bg-surface">
        <div className="h-8 border-b border-surface-muted flex items-center justify-between px-4">
          <span className="h-2.5 w-16 rounded bg-surface-muted" />
          <span className="flex gap-2">{[0,1,2,3].map(i => <span key={i} className="h-1.5 w-8 rounded bg-surface-muted" />)}</span>
        </div>
        {layout === "centered" ? (
          <>
            <div className="h-32 bg-[#1f2937] flex flex-col items-center justify-center gap-2 pt-2">
              <span className="h-3.5 w-56 rounded bg-white/40" />
              <span className="h-2 w-40 rounded bg-white/25" />
              <span className="h-6 w-24 rounded mt-1" style={{ backgroundColor: accent }} />
            </div>
            <div className="flex gap-3 px-6 py-4 justify-center">
              {[0,1,2].map(i => (
                <div key={i} className="w-32 rounded bg-surface-muted p-3 space-y-1.5">
                  <span className="block h-7 w-7 rounded bg-border" />
                  <span className="block h-2 w-20 rounded bg-border" />
                  <span className="block h-1.5 w-24 rounded bg-border" />
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="h-32 flex">
              <div className="w-1/2 p-5 flex flex-col justify-center gap-2">
                <span className="h-4 w-40 rounded bg-foreground/80" />
                <span className="h-2 w-44 rounded bg-surface-muted" />
                <span className="h-2 w-32 rounded bg-surface-muted" />
                <span className="h-6 w-24 rounded mt-1" style={{ backgroundColor: accent }} />
              </div>
              <div className="w-1/2 bg-[#1f2937]" />
            </div>
            <div className="h-20 flex bg-surface-muted">
              <div className="w-2/5 bg-border" />
              <div className="flex-1 p-4 flex flex-col justify-center gap-1.5">
                <span className="h-2.5 w-32 rounded bg-foreground/30" />
                <span className="h-2 w-52 rounded bg-border" />
                <span className="h-2 w-44 rounded bg-border" />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function StepBrand({ brand, setBrand }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold">Step 3 — Brand guide</h2>
        <p className="text-[13px] text-muted-foreground">Colors, logo and fonts. These style the generated site — and later carry into the WordPress theme.</p>
      </div>
      <div className="flex gap-4">
        <ColorField label="Primary color" value={brand.primary} onChange={(v) => setBrand({ ...brand, primary: v })} />
        <ColorField label="Secondary color" value={brand.secondary} onChange={(v) => setBrand({ ...brand, secondary: v })} />
      </div>
      <div>
        <label className="block text-xs font-medium text-muted-foreground mb-1.5">Logo</label>
        {brand.logoUrl ? (
          <div className="flex items-center gap-3">
            <img src={brand.logoUrl} alt="logo" className="h-14 w-14 rounded object-contain bg-surface-muted p-1" />
            <button onClick={() => setBrand({ ...brand, logoUrl: undefined })} className="text-xs text-danger">Remove logo</button>
          </div>
        ) : (
          <label className="block w-full h-28 rounded border border-dashed border-border bg-surface-muted flex items-center justify-center text-sm text-muted-foreground cursor-pointer hover:bg-border/40">
            Click to upload (PNG / JPG / SVG / WebP)
            <input
              type="file"
              accept="image/png,image/jpeg,image/svg+xml,image/webp"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) setBrand({ ...brand, logoUrl: await fileToDataUrl(file) });
              }}
            />
          </label>
        )}
      </div>
      <div className="flex gap-4">
        <FontSelect label="Heading font" value={brand.headingFont} onChange={(v) => setBrand({ ...brand, headingFont: v })} />
        <FontSelect label="Body font" value={brand.bodyFont} onChange={(v) => setBrand({ ...brand, bodyFont: v })} />
      </div>
      <div className="rounded bg-surface-muted p-3.5 space-y-1" style={{ fontFamily: brand.bodyFont }}>
        <div className="text-[11px] text-muted-foreground">Font preview</div>
        <div className="text-lg font-bold" style={{ fontFamily: brand.headingFont }}>{brand.headingFont} — Überschrift</div>
        <div className="text-sm">{brand.bodyFont} — Fließtext für den Inhalt der Seite.</div>
      </div>
    </div>
  );
}

function FontSelect({ label, value, onChange }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-muted-foreground">{label}</label>
      <select
        value={FONTS.includes(value) ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-[280px] h-[42px] rounded bg-background border border-border px-3 text-sm focus:outline-none focus:border-accent"
      >
        {!FONTS.includes(value) && <option value="">{value || "Choose a font"}</option>}
        {FONTS.map((f) => (
          <option key={f} value={f}>{f}</option>
        ))}
      </select>
    </div>
  );
}

async function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function Field({ label, placeholder, w, value, onChange }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-muted-foreground">{label}</label>
      <input
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${w} h-[42px] rounded bg-background border border-border px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-accent`}
      />
    </div>
  );
}

function ColorField({ label, value, onChange }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-muted-foreground">{label}</label>
      <div className="flex items-center gap-2 rounded bg-background border border-border px-3 h-[42px] w-[200px]">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-6 w-6 rounded cursor-pointer border-0 bg-transparent" />
        <span className="text-sm font-mono">{value}</span>
      </div>
    </div>
  );
}
