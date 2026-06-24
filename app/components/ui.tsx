"use client";

import Link from "next/link";

/* Small set of shared primitives. Every color comes from the token system
   (Tailwind classes -> CSS vars), so re-theming is a globals.css edit. */

export function Button({ children, variant = "secondary", className = "", ...props }) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded font-medium text-sm px-4 py-2.5 transition-colors disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-accent text-accent-foreground hover:bg-accent-hover font-semibold",
    secondary: "bg-surface-muted text-foreground hover:bg-border/60",
    ghost: "border border-border text-foreground hover:bg-surface-muted",
    danger: "border border-danger text-danger hover:bg-danger-soft",
    locked: "bg-locked text-white cursor-not-allowed",
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Badge({ children, tone = "muted" }) {
  const tones = {
    live: "bg-success-soft text-accent-soft-foreground",
    won: "bg-success-soft text-accent-soft-foreground",
    pitched: "bg-warning-soft text-warning",
    draft: "bg-surface-muted text-muted-foreground",
    muted: "bg-surface-muted text-muted-foreground",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Card({ children, className = "" }) {
  return (
    <div className={`bg-surface border border-border rounded-lg shadow-card ${className}`}>
      {children}
    </div>
  );
}

export function TopBar({ title, backHref }: { title?: string; backHref?: string }) {
  return (
    <header className="h-14 bg-surface border-b border-border flex items-center justify-between px-5 sticky top-0 z-20">
      <div className="flex items-center gap-2.5">
        {backHref && (
          <Link
            href={backHref}
            title="Back"
            className="h-8 w-8 rounded-full border border-border flex items-center justify-center text-sm hover:bg-surface-muted"
          >
            ←
          </Link>
        )}
        <Link href="/dashboard" className="font-display font-bold text-base flex items-center gap-1.5">
          <span className="text-accent">⚡</span> SiteForge
        </Link>
      </div>
      <div className="flex items-center gap-3">
        {title && <span className="text-[13px] text-muted-foreground">{title}</span>}
        <div className="h-7 w-7 rounded-full bg-surface-muted" />
      </div>
    </header>
  );
}
