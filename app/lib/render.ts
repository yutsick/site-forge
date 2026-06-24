// Static site renderer: turns a Project (section-schema + brand) into a complete
// standalone HTML document with inline CSS. This is the Phase-1 renderer whose
// output is what gets deployed to a Vercel subdomain. The Phase-2 WordPress
// renderer will read the SAME sections[] — keep them in sync.
import type { Project, Section } from "@/app/lib/data";
import { googleFontsHref, contrastColor } from "@/app/lib/data";
import { t, type Strings } from "@/app/lib/i18n";

function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function heroHtml(s: Section, p: Project): string {
  const f = s.fields;
  const split = p.template === "modern";
  const logo = p.brand.logoUrl ? `<img class="hero-logo" src="${esc(p.brand.logoUrl)}" alt="${esc(p.businessName)}" />` : "";
  const inner = `
    ${logo}
    <h1>${esc(f.headline) || "Willkommen"}</h1>
    <p>${esc(f.subtext) || ""}</p>
    ${f.cta ? `<a class="btn" href="#kontakt">${esc(f.cta)}</a>` : ""}
  `;
  if (split) {
    const media = f.image?.url
      ? `<div class="hero__media" style="background-image:url('${esc(f.image.url)}')"></div>`
      : `<div class="hero__media"></div>`;
    return `<section class="hero hero--split">
      <div class="hero__text">${inner}</div>
      ${media}
    </section>`;
  }
  return `<section class="hero hero--centered">${inner}</section>`;
}

function servicesHtml(s: Section): string {
  const items: any[] = s.fields.items ?? [];
  if (items.length === 0) return "";
  const cards = items
    .map((it) => {
      const icon = it.image
        ? `<div class="card__icon card__icon--img" style="background-image:url('${esc(it.image)}')"></div>`
        : `<div class="card__icon"></div>`;
      return `<div class="card">
        ${icon}
        <h3>${esc(it.title) || "Leistung"}</h3>
        <p>${esc(it.text) || ""}</p>
      </div>`;
    })
    .join("");
  return `<section class="services"><div class="grid">${cards}</div></section>`;
}

function galleryHtml(s: Section): string {
  const images: any[] = s.fields.images ?? [];
  if (images.length === 0) return "";
  const cells = images
    .map((img) =>
      img?.url
        ? `<div class="gallery__cell" style="background-image:url('${esc(img.url)}')"></div>`
        : `<div class="gallery__cell gallery__cell--empty"></div>`
    )
    .join("");
  return `<section class="gallery"><div class="gallery__grid">${cells}</div>
    <p class="credit">Bilder: Pexels / Unsplash (Demo)</p></section>`;
}

function contactHtml(s: Section, S: Strings): string {
  const f = s.fields;
  const rows = [
    f.email ? `<a href="mailto:${esc(f.email)}">${esc(f.email)}</a>` : "",
    f.phone ? `<a href="tel:${esc(f.phone)}">${esc(f.phone)}</a>` : "",
    f.address ? `<span>${esc(f.address)}</span>` : "",
  ].filter(Boolean).join("");
  return `<section class="contact" id="kontakt">
    <h2>${esc(S.contact)}</h2>
    <div class="contact__rows">${rows || "<span>—</span>"}</div>
  </section>`;
}

function aboutHtml(s: Section, S: Strings): string {
  const f = s.fields;
  const img = f.image?.url ? `<div class="about__img" style="background-image:url('${esc(f.image.url)}')"></div>` : `<div class="about__img about__img--empty"></div>`;
  return `<section class="about">
    <div class="about__text"><h2>${esc(f.heading) || esc(S.aboutHeading)}</h2><p>${esc(f.text) || ""}</p></div>
    ${img}
  </section>`;
}

function teamHtml(s: Section, S: Strings): string {
  const members: any[] = s.fields.members ?? [];
  if (members.length === 0) return "";
  const cards = members.map((m) => {
    const av = m.image ? `<div class="team__avatar" style="background-image:url('${esc(m.image)}')"></div>` : `<div class="team__avatar team__avatar--empty"></div>`;
    return `<div class="team__member">${av}<div class="team__name">${esc(m.name) || ""}</div><div class="team__role">${esc(m.role) || ""}</div></div>`;
  }).join("");
  return `<section class="team"><h2>${esc(s.fields.heading) || esc(S.teamHeading)}</h2><div class="team__grid">${cards}</div></section>`;
}

function testimonialsHtml(s: Section, S: Strings): string {
  const items: any[] = s.fields.items ?? [];
  if (items.length === 0) return "";
  const cards = items.map((it) => `<div class="quote"><p>${esc(it.quote) || ""}</p><div class="quote__author">${esc(it.author) || ""}</div></div>`).join("");
  return `<section class="testimonials"><h2>${esc(s.fields.heading) || esc(S.testimonialsHeading)}</h2><div class="quote__grid">${cards}</div></section>`;
}

function pricingHtml(s: Section, S: Strings): string {
  const items: any[] = s.fields.items ?? [];
  if (items.length === 0) return "";
  const cards = items.map((it) => `<div class="price"><div class="price__title">${esc(it.title) || ""}</div><div class="price__amount">${esc(it.price) || ""}</div><div class="price__desc">${esc(it.desc) || ""}</div></div>`).join("");
  return `<section class="pricing"><h2>${esc(s.fields.heading) || esc(S.pricingHeading)}</h2><div class="price__grid">${cards}</div></section>`;
}

function hoursHtml(s: Section, S: Strings): string {
  const rows: any[] = s.fields.rows ?? [];
  const list = rows.map((r) => `<div class="hours__row"><span>${esc(r.day) || ""}</span><span>${esc(r.time) || ""}</span></div>`).join("");
  return `<section class="hours"><h2>${esc(s.fields.heading) || esc(S.hoursHeading)}</h2><div class="hours__list">${list}</div></section>`;
}

function faqHtml(s: Section, S: Strings): string {
  const items: any[] = s.fields.items ?? [];
  if (items.length === 0) return "";
  const list = items.map((it) => `<div class="faq__item"><div class="faq__q">${esc(it.q) || ""}</div><div class="faq__a">${esc(it.a) || ""}</div></div>`).join("");
  return `<section class="faq"><h2>${esc(s.fields.heading) || esc(S.faqHeading)}</h2><div class="faq__list">${list}</div></section>`;
}

function ctaHtml(s: Section, S: Strings): string {
  const f = s.fields;
  return `<section class="cta">
    <h2>${esc(f.heading) || esc(S.ctaHeading)}</h2>
    <p>${esc(f.text) || ""}</p>
    ${f.cta ? `<a class="cta__btn" href="#kontakt">${esc(f.cta)}</a>` : ""}
  </section>`;
}

function sectionHtml(s: Section, p: Project, S: Strings): string {
  switch (s.type) {
    case "hero": return heroHtml(s, p);
    case "services": return servicesHtml(s);
    case "about": return aboutHtml(s, S);
    case "gallery": return galleryHtml(s);
    case "team": return teamHtml(s, S);
    case "testimonials": return testimonialsHtml(s, S);
    case "pricing": return pricingHtml(s, S);
    case "hours": return hoursHtml(s, S);
    case "faq": return faqHtml(s, S);
    case "cta": return ctaHtml(s, S);
    case "contact": return contactHtml(s, S);
    case "demo-notice": return ""; // rendered as a fixed banner, not inline
    default: return "";
  }
}

export function renderSiteHtml(p: Project): string {
  const S = t(p.language);
  const demo = p.sections.find((s) => s.type === "demo-notice");
  const bannerText = (demo?.fields.text as string) || S.demoBanner;
  const body = p.sections.map((s) => sectionHtml(s, p, S)).join("\n");
  const fontsHref = googleFontsHref([p.brand.headingFont, p.brand.bodyFont]);

  return `<!doctype html>
<html lang="${esc(p.language || "en")}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex,nofollow" />
<title>${esc(p.businessName)} — ${esc(p.city)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
${fontsHref ? `<link rel="stylesheet" href="${esc(fontsHref)}" />` : ""}
<style>
  :root{
    --primary:${esc(p.brand.primary)};
    --secondary:${esc(p.brand.secondary)};
    --on-primary:${contrastColor(p.brand.primary)};
    --on-secondary:${contrastColor(p.brand.secondary)};
    --heading:'${esc(p.brand.headingFont)}',system-ui,sans-serif;
    --body:'${esc(p.brand.bodyFont)}',system-ui,sans-serif;
    --ink:#1a1a1a; --muted:#6b7280; --line:#e5e7eb; --bg:#fff; --soft:#f6f7f9;
  }
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:var(--body);color:var(--ink);background:var(--bg);line-height:1.55}
  h1,h2,h3{font-family:var(--heading);line-height:1.15}
  img{max-width:100%;display:block}
  a{color:inherit}
  .demo-banner{background:#fde68a;color:#3f2d05;text-align:center;font-size:13px;font-weight:600;padding:7px 12px}
  .nav{display:flex;align-items:center;justify-content:space-between;padding:16px clamp(20px,5vw,64px);border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--bg);z-index:10}
  .nav__brand{font-family:var(--heading);font-weight:700;font-size:18px}
  .nav__links{display:flex;gap:22px;font-size:14px;color:var(--muted)}
  .nav__links a{text-decoration:none}
  .btn{display:inline-block;background:var(--primary);color:var(--on-primary);text-decoration:none;font-weight:600;padding:12px 22px;border-radius:8px;margin-top:8px}
  .hero{padding:clamp(48px,8vw,96px) clamp(20px,5vw,64px);background:var(--secondary);color:var(--on-secondary)}
  .hero--centered{text-align:center;display:flex;flex-direction:column;align-items:center;gap:14px}
  .hero h1{font-size:clamp(28px,5vw,48px);max-width:18ch}
  .hero p{font-size:clamp(15px,2vw,19px);opacity:.85;max-width:52ch;margin:0 auto}
  .hero-logo{height:48px;object-fit:contain;margin-bottom:8px}
  .hero--split{display:grid;grid-template-columns:1fr 1fr;gap:0;padding:0;align-items:stretch}
  .hero--split .hero__text{padding:clamp(40px,6vw,80px) clamp(20px,4vw,56px);display:flex;flex-direction:column;align-items:flex-start;gap:14px;justify-content:center;text-align:left}
  .hero--split .hero-logo{align-self:flex-start}
  .hero--split .hero__media{background:linear-gradient(135deg,var(--primary),var(--secondary));background-size:cover;background-position:center;min-height:320px}
  .hero--split h1{text-align:left}.hero--split p{margin:0}
  .services{padding:clamp(40px,6vw,80px) clamp(20px,5vw,64px)}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px;max-width:1100px;margin:0 auto}
  .card{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:22px}
  .card__icon{width:44px;height:44px;border-radius:10px;background:var(--primary);opacity:.18;margin-bottom:14px}
  .card__icon--img{opacity:1;background-size:cover;background-position:center}
  .card h3{font-size:18px;margin-bottom:6px}
  .card p{color:var(--muted);font-size:14px}
  .gallery{padding:0 clamp(20px,5vw,64px) clamp(32px,5vw,64px)}
  .gallery__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;max-width:1100px;margin:0 auto}
  .gallery__cell{aspect-ratio:4/3;border-radius:10px;background-size:cover;background-position:center}
  .gallery__cell--empty{background:var(--soft);border:1px solid var(--line)}
  .credit{color:var(--muted);font-size:11px;max-width:1100px;margin:10px auto 0}
  .contact{padding:clamp(40px,6vw,80px) clamp(20px,5vw,64px);background:var(--soft);text-align:center}
  .contact h2{font-size:clamp(22px,3vw,32px);margin-bottom:16px}
  .contact__rows{display:flex;flex-direction:column;gap:6px;align-items:center;color:var(--muted)}
  .contact__rows a{text-decoration:none}
  section h2{font-size:clamp(22px,3vw,32px);text-align:center}
  .about{display:grid;grid-template-columns:1fr 1fr;gap:clamp(24px,4vw,48px);align-items:center;padding:clamp(40px,6vw,80px) clamp(20px,5vw,64px);max-width:1100px;margin:0 auto}
  .about__text h2{text-align:left;margin-bottom:12px}.about__text p{color:var(--muted)}
  .about__img{min-height:220px;border-radius:12px;background-size:cover;background-position:center}
  .about__img--empty{background:var(--soft);border:1px solid var(--line)}
  .team,.testimonials,.pricing,.faq,.hours{padding:clamp(40px,6vw,80px) clamp(20px,5vw,64px)}
  .team__grid{display:flex;flex-wrap:wrap;gap:28px;justify-content:center;margin-top:24px}
  .team__member{width:160px;text-align:center}
  .team__avatar{width:88px;height:88px;border-radius:50%;margin:0 auto 10px;background-size:cover;background-position:center}
  .team__avatar--empty{background:var(--soft);border:1px solid var(--line)}
  .team__name{font-weight:600}.team__role{color:var(--muted);font-size:13px}
  .quote__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px;max-width:1100px;margin:24px auto 0}
  .quote{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:22px}
  .quote p{font-style:italic}.quote__author{margin-top:10px;font-weight:600;color:var(--muted);font-size:13px}
  .price__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;max-width:1100px;margin:24px auto 0}
  .price{border:1px solid var(--line);border-radius:12px;padding:24px;text-align:center}
  .price__title{font-weight:600}.price__amount{font-size:32px;font-weight:800;color:var(--primary);margin:6px 0}.price__desc{color:var(--muted);font-size:13px}
  .hours__list{max-width:460px;margin:20px auto 0}
  .hours__row{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--line)}
  .faq__list{max-width:720px;margin:20px auto 0;display:flex;flex-direction:column;gap:12px}
  .faq__item{background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:16px}
  .faq__q{font-weight:600}.faq__a{color:var(--muted);font-size:14px;margin-top:4px}
  .cta{padding:clamp(40px,6vw,80px) clamp(20px,5vw,64px);background:var(--primary);color:var(--on-primary);text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px}
  .cta h2{color:var(--on-primary)}.cta p{opacity:.9;max-width:48ch}
  .cta__btn{display:inline-block;background:var(--on-primary);color:var(--primary);font-weight:700;text-decoration:none;padding:12px 26px;border-radius:8px;margin-top:6px}
  footer{padding:28px;text-align:center;color:var(--muted);font-size:12px;border-top:1px solid var(--line)}
  @media(max-width:640px){.hero--split,.about{grid-template-columns:1fr}.nav__links{display:none}}
</style>
</head>
<body>
  <div class="demo-banner">⚠ ${esc(bannerText)}</div>
  <nav class="nav">
    <span class="nav__brand">${esc(p.businessName)}</span>
    <div class="nav__links"><a href="#">${esc(S.navStart)}</a><a href="#">${esc(S.navOffer)}</a><a href="#">${esc(S.navAbout)}</a><a href="#kontakt">${esc(S.contact)}</a></div>
  </nav>
  ${body}
  <footer>${esc(bannerText)} · © ${new Date().getFullYear()} ${esc(p.businessName)}</footer>
</body>
</html>`;
}
