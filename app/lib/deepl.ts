// DeepL translation helper. Fails open: on any error returns the original text,
// so generation never breaks just because translation hiccuped.
const TARGET: Record<string, string> = {
  en: "EN-US", de: "DE", uk: "UK", fr: "FR", es: "ES",
  it: "IT", pl: "PL", nl: "NL", cs: "CS", sk: "SK",
};

export async function translate(text: string, lang: string): Promise<string> {
  const key = process.env.DEEPL_API_KEY;
  if (!key || !text.trim()) return text;
  const base = process.env.DEEPL_API_URL || "https://api-free.deepl.com";
  const target = TARGET[lang] || lang.toUpperCase();
  try {
    const res = await fetch(`${base}/v2/translate`, {
      method: "POST",
      headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text: [text], target_lang: target }),
    });
    if (!res.ok) return text;
    const d = await res.json();
    return d.translations?.[0]?.text || text;
  } catch {
    return text;
  }
}
