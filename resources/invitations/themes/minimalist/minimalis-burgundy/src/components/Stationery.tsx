import type { ReactNode } from "react";
import { asset } from "../lib/presentation.mjs";

export function Flowers({ placement = "top" }: { placement?: "top" | "bottom" }) {
  return <img className={`mb-flowers mb-flowers-${placement}`} src={asset("images/burgundy-botanical.webp")} alt="" aria-hidden="true" width={650} height={898} loading="lazy" onError={event => { event.currentTarget.hidden = true; }}/>;
}

export function WaxSeal({ initials = "R", className = "" }: { initials?: string; className?: string }) {
  return <div className={`mb-seal ${className}`} aria-hidden="true"><svg viewBox="0 0 100 110" fill="none"><path d="M50 3C65 3 69 12 72 21C89 19 100 31 95 46C104 59 98 73 83 77C80 93 63 99 50 94C37 100 20 93 18 78C2 74-3 58 6 46C0 31 12 19 28 21C30 12 36 3 50 3Z" fill="currentColor"/><path d="M50 13C62 13 62 25 70 29C83 27 91 36 84 47C92 58 87 66 76 68C73 82 60 87 50 82C40 87 26 82 24 68C12 66 7 58 15 47C8 36 17 27 30 29C39 25 38 13 50 13Z" stroke="var(--seal-ink,#C9AC9C)" opacity=".5"/><circle cx="50" cy="49" r="23" stroke="var(--seal-ink,#C9AC9C)" opacity=".3"/></svg><span>{initials.slice(0,3)}</span></div>;
}

export function PaperFrame({ children, flowers = true, className = "" }: { children: ReactNode; flowers?: boolean; className?: string }) {
  return <div className={`mb-paper ${className}`}><div className="mb-paper-content">{children}</div></div>;
}

export function Heading({ children }: { children: ReactNode }) { return <h2 className="mb-heading" data-mb-reveal="type">{children}</h2>; }
