// Site-language strings. The ADMIN stays English; this localizes the GENERATED
// site's chrome + default block headings. Falls back to English for unknown codes.
// (Later, DeepL can fill languages we don't hardcode here.)

export const LANGUAGES = [
  { code: "de", label: "Deutsch" },
  { code: "en", label: "English" },
  { code: "uk", label: "Українська" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "it", label: "Italiano" },
  { code: "pl", label: "Polski" },
  { code: "nl", label: "Nederlands" },
  { code: "cs", label: "Čeština" },
  { code: "sk", label: "Slovenčina" },
];

export interface Strings {
  navStart: string;
  navOffer: string;
  navAbout: string;
  contact: string;
  aboutHeading: string;
  teamHeading: string;
  testimonialsHeading: string;
  pricingHeading: string;
  hoursHeading: string;
  faqHeading: string;
  ctaHeading: string;
  demoBanner: string;
}

const STRINGS: Record<string, Strings> = {
  de: {
    navStart: "Start", navOffer: "Angebot", navAbout: "Über uns", contact: "Kontakt",
    aboutHeading: "Über uns", teamHeading: "Unser Team", testimonialsHeading: "Kundenstimmen",
    pricingHeading: "Preise", hoursHeading: "Öffnungszeiten", faqHeading: "Häufige Fragen",
    ctaHeading: "Bereit loszulegen?", demoBanner: "Nur zur Demonstration · Not for commercial use",
  },
  en: {
    navStart: "Home", navOffer: "Services", navAbout: "About", contact: "Contact",
    aboutHeading: "About us", teamHeading: "Our team", testimonialsHeading: "Testimonials",
    pricingHeading: "Pricing", hoursHeading: "Opening hours", faqHeading: "FAQ",
    ctaHeading: "Ready to start?", demoBanner: "Demo only · Not for commercial use",
  },
  uk: {
    navStart: "Головна", navOffer: "Послуги", navAbout: "Про нас", contact: "Контакти",
    aboutHeading: "Про нас", teamHeading: "Наша команда", testimonialsHeading: "Відгуки",
    pricingHeading: "Ціни", hoursHeading: "Години роботи", faqHeading: "Часті запитання",
    ctaHeading: "Готові почати?", demoBanner: "Лише демо · Не для комерційного використання",
  },
  fr: {
    navStart: "Accueil", navOffer: "Services", navAbout: "À propos", contact: "Contact",
    aboutHeading: "À propos", teamHeading: "Notre équipe", testimonialsHeading: "Témoignages",
    pricingHeading: "Tarifs", hoursHeading: "Horaires", faqHeading: "FAQ",
    ctaHeading: "Prêt à commencer ?", demoBanner: "Démo uniquement · Usage non commercial",
  },
  es: {
    navStart: "Inicio", navOffer: "Servicios", navAbout: "Nosotros", contact: "Contacto",
    aboutHeading: "Sobre nosotros", teamHeading: "Nuestro equipo", testimonialsHeading: "Opiniones",
    pricingHeading: "Precios", hoursHeading: "Horario", faqHeading: "Preguntas frecuentes",
    ctaHeading: "¿Listo para empezar?", demoBanner: "Solo demostración · Uso no comercial",
  },
  it: {
    navStart: "Home", navOffer: "Servizi", navAbout: "Chi siamo", contact: "Contatti",
    aboutHeading: "Chi siamo", teamHeading: "Il nostro team", testimonialsHeading: "Recensioni",
    pricingHeading: "Prezzi", hoursHeading: "Orari", faqHeading: "FAQ",
    ctaHeading: "Pronto a iniziare?", demoBanner: "Solo demo · Non per uso commerciale",
  },
  pl: {
    navStart: "Start", navOffer: "Usługi", navAbout: "O nas", contact: "Kontakt",
    aboutHeading: "O nas", teamHeading: "Nasz zespół", testimonialsHeading: "Opinie",
    pricingHeading: "Cennik", hoursHeading: "Godziny otwarcia", faqHeading: "FAQ",
    ctaHeading: "Gotowy, by zacząć?", demoBanner: "Tylko demo · Nie do użytku komercyjnego",
  },
  nl: {
    navStart: "Home", navOffer: "Diensten", navAbout: "Over ons", contact: "Contact",
    aboutHeading: "Over ons", teamHeading: "Ons team", testimonialsHeading: "Reviews",
    pricingHeading: "Prijzen", hoursHeading: "Openingstijden", faqHeading: "FAQ",
    ctaHeading: "Klaar om te beginnen?", demoBanner: "Alleen demo · Niet voor commercieel gebruik",
  },
  cs: {
    navStart: "Úvod", navOffer: "Služby", navAbout: "O nás", contact: "Kontakt",
    aboutHeading: "O nás", teamHeading: "Náš tým", testimonialsHeading: "Reference",
    pricingHeading: "Ceník", hoursHeading: "Otevírací doba", faqHeading: "Časté dotazy",
    ctaHeading: "Začněme?", demoBanner: "Pouze demo · Nekomerční použití",
  },
  sk: {
    navStart: "Úvod", navOffer: "Služby", navAbout: "O nás", contact: "Kontakt",
    aboutHeading: "O nás", teamHeading: "Náš tím", testimonialsHeading: "Referencie",
    pricingHeading: "Cenník", hoursHeading: "Otváracie hodiny", faqHeading: "Časté otázky",
    ctaHeading: "Začnime?", demoBanner: "Iba demo · Nekomerčné použitie",
  },
};

export function t(lang: string | undefined): Strings {
  return STRINGS[lang ?? "en"] ?? STRINGS.en;
}
