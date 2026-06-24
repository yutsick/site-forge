import { NextResponse } from "next/server";
import { translate } from "@/app/lib/deepl";

export const dynamic = "force-dynamic";

// JSON shape instruction per generatable block type. {N} = item count.
const SHAPES: Record<string, string> = {
  hero: `{"headline": string (max ~7 words, punchy), "subtext": string (one sentence), "cta": string (2-3 word button label)}`,
  services: `{"items": [{"title": string (2-4 words), "text": string (one short sentence)}]} with exactly {N} items`,
  about: `{"heading": string, "text": string (2-3 sentences about the business)}`,
  testimonials: `{"items": [{"quote": string (1-2 sentences, realistic customer review), "author": string (a plausible first name + last initial)}]} with exactly {N} items`,
  pricing: `{"items": [{"title": string (package name), "price": string (e.g. "€49"), "desc": string (short)}]} with exactly {N} items`,
  faq: `{"items": [{"q": string (question), "a": string (concise answer)}]} with exactly {N} items`,
  cta: `{"heading": string (call to action), "text": string (one motivating sentence), "cta": string (2-3 word button label)}`,
};

export async function POST(req: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "OPENAI_API_KEY is not set" }, { status: 500 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { blockType, context, currentFields } = body ?? {};
  const shape = SHAPES[blockType];
  if (!shape) return NextResponse.json({ error: `Block "${blockType}" is not generatable` }, { status: 400 });

  const count = Array.isArray(currentFields?.items) && currentFields.items.length ? currentFields.items.length : 3;
  const instruction = shape.replace("{N}", String(count));
  const lang = context?.language ?? "en";

  // The brief may be written in any language — DeepL-translate it into the site
  // language so the model works from a consistent source.
  const brief = context?.description ? await translate(String(context.description), lang) : "";

  const system = `You are a professional website copywriter. Write concise, persuasive, natural marketing copy. Write ALL text in the language with ISO code "${lang}". Output ONLY valid minified JSON matching the requested shape — no markdown, no commentary.`;
  const user = `Business name: "${context?.businessName ?? ""}".
City: "${context?.city ?? ""}".
Industry: "${context?.vertical ?? ""}".
${brief ? `About the business: ${brief}` : ""}
Write copy for the "${blockType}" section of this business's website.
Return JSON exactly in this shape: ${instruction}
Make it specific to this business and idiomatic in language "${lang}".`;

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: { type: "json_object" },
        temperature: 0.8,
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      let msg = `OpenAI error ${res.status}`;
      try {
        const j = JSON.parse(detail);
        if (j?.error?.message) msg = j.error.message;
      } catch {}
      if (res.status === 429) msg = `OpenAI: no quota/credits on this account. Add billing at platform.openai.com/account/billing. (${msg})`;
      return NextResponse.json({ error: msg }, { status: 502 });
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content ?? "{}";
    let fields: Record<string, any>;
    try {
      fields = JSON.parse(content);
    } catch {
      return NextResponse.json({ error: "Model returned invalid JSON" }, { status: 502 });
    }
    return NextResponse.json({ fields });
  } catch {
    return NextResponse.json({ error: "Request to OpenAI failed" }, { status: 502 });
  }
}
