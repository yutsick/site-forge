/** @type {import('tailwindcss').Config} */

// Every Tailwind color below points back to a CSS variable defined in
// app/globals.css. This means: change a color in globals.css :root and the
// whole app updates — no edits needed here. The hsl(var(--x) / <alpha-value>)
// pattern gives us opacity modifiers for free (e.g. bg-accent/50, text-foreground/70).
const token = (name) => `hsl(var(--${name}) / <alpha-value>)`;

module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: token("background"),
        surface: {
          DEFAULT: token("surface"),
          muted: token("surface-muted"),
        },
        border: token("border"),
        foreground: token("foreground"),
        "muted-foreground": token("muted-foreground"),
        accent: {
          DEFAULT: token("accent"),
          hover: token("accent-hover"),
          foreground: token("accent-foreground"),
          soft: token("accent-soft"),
          "soft-foreground": token("accent-soft-foreground"),
        },
        success: { DEFAULT: token("success"), soft: token("success-soft") },
        warning: { DEFAULT: token("warning"), soft: token("warning-soft") },
        danger: { DEFAULT: token("danger"), soft: token("danger-soft") },
        locked: token("locked"),
      },
      fontFamily: {
        // Maps to the swappable CSS vars; use `font-display` and `font-body`.
        display: ["var(--font-display)"],
        body: ["var(--font-body)"],
      },
      borderRadius: {
        DEFAULT: "var(--radius)",
        sm: "var(--radius-sm)",
        lg: "var(--radius-lg)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        pop: "var(--shadow-pop)",
      },
    },
  },
  plugins: [],
};
