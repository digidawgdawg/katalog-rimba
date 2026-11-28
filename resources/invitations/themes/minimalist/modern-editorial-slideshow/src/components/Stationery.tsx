import type { ReactNode } from "react";

/** Original vector artwork: no external fonts, scripts, filters or image dependencies. */
export function Botanical({ className = "" }: { className?: string }) {
  return <svg className={`editorial-botanical ${className}`} viewBox="0 0 160 210" fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden="true">
    <path d="M81 202C74 162 88 135 83 100S71 47 89 11M82 154C45 150 30 132 23 104C57 111 76 129 82 154ZM84 126C110 117 130 95 132 71C104 80 88 99 84 126ZM80 83C51 74 44 57 46 34C70 45 77 63 80 83ZM85 53C104 48 116 34 115 16C98 24 89 37 85 53Z"/>
    <path d="M80 177C106 170 118 153 121 137M80 178C94 147 114 137 132 140C127 162 106 175 80 178Z"/>
    <circle cx="89" cy="11" r="4"/><path d="M54 189h54M66 196h30"/>
  </svg>;
}

export function Seal({ initials = "R" }: { initials?: string }) {
  return <div className="editorial-seal" aria-hidden="true"><svg viewBox="0 0 100 100" fill="none">
    <path d="M50 4L59 7L69 6L76 14L86 18L88 29L96 38L93 49L96 60L89 69L85 81L74 85L66 94L54 92L44 97L34 91L23 90L18 80L8 74L9 62L3 52L8 42L7 30L18 24L23 13L35 12L43 5Z" fill="currentColor"/>
    <circle cx="50" cy="50" r="34" stroke="var(--seal-ink,#E9D8BF)" opacity=".65"/><circle cx="50" cy="50" r="30" stroke="var(--seal-ink,#E9D8BF)" opacity=".3"/>
  </svg><span>{initials.slice(0, 3)}</span></div>;
}

export function Paper({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`editorial-paper ${className}`}><div className="paper-corner corner-tl"/><div className="paper-corner corner-br"/>{children}</div>;
}

export function SectionHeading({ label, title }: { label: string; title: string }) {
  return <header className="editorial-heading"><p className="editorial-label">{label}</p><h1>{title}</h1></header>;
}
