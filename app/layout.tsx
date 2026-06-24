import "./globals.css";

export const metadata = {
  title: "SiteForge — demo sites in a few clicks",
  description: "Generate, deploy, and pitch German SMB demo sites. WordPress handoff after the deal.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Fonts are loaded via a stylesheet link below and consumed through the
  // --font-display / --font-body CSS variables defined in globals.css.
  // (On your machine / Vercel you can swap this for next/font/google if you
  //  prefer self-hosted fonts — the token vars stay identical.)
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
