import type { InvitationConfig } from "../lib/config-types";
import { asset } from "../lib/presentation.mjs";
import Photo from "./Photo";

export function Lantern({ className = "" }: { className?: string }) {
  return <div className={`sk-lantern ${className}`} aria-hidden="true"><img src={asset("images/gold-lantern.webp")} alt="" width="360" height="640" loading="lazy" decoding="async" onError={event => { event.currentTarget.hidden = true; }}/></div>;
}
export function HeritageArt({ kind = "pavilion", className = "" }: { kind?: "pavilion" | "tree" | "botanical"; className?: string }) {
  if (kind === "tree") return <Lantern className={className}/>;
  if (kind === "botanical") return <Songket className={className}/>;
  return <img className={`sk-palace ${className}`} src={asset("images/refresh/serambi-riau-v2.webp")} width="1024" height="1536" alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}
export function MelayuPortal({className=""}:{className?:string}) {
  return <div className={`sk-portal ${className}`} aria-hidden="true">{["left","right"].map(side=><span key={side} className={`sk-portal-half sk-portal-${side}`}><img src={asset("images/refresh/serambi-portal-v2.webp")} width="960" height="1280" alt="" decoding="async"/></span>)}</div>;
}
export function MelayuCorner({className=""}:{className?:string}) {
  return <img className={`sk-melayu-corner ${className}`} src={asset("images/refresh/awan-larat-v2.webp")} width="650" height="635" alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}
export function TepakSirih() {
  return <img className="sk-tepak-sirih" src={asset("images/refresh/tepak-sirih-v2.webp")} width="650" height="510" alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}
export function FramedPhoto({ src, alt, eager = false }: { src: string; alt: string; eager?: boolean }) {
  return <div className="sk-framed-photo"><div className="sk-photo-window"><Photo src={src} alt={alt} eager={eager}/></div><MelayuPortal/></div>;
}
export function SectionHeading({ title }: { title: string }) { return <header className="sk-section-heading"><h2>{title}</h2><Flourish/></header>; }
export function Monogram({ couple }: { couple: InvitationConfig["couple"] }) { return <span className="sk-monogram" aria-hidden="true">{couple.bride.name.slice(0,1)}<i>&amp;</i>{couple.groom.name.slice(0,1)}</span>; }
export function Songket({className=""}:{className?:string}) {
  return <svg className={`sk-songket ${className}`} viewBox="0 0 180 40" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d="M0 34h180M0 39h180M8 29 18 5l10 24-10-8L8 29Zm36 0L54 5l10 24-10-8-10 8Zm36 0L90 5l10 24-10-8-10 8Zm36 0 10-24 10 24-10-8-10 8Zm36 0 10-24 10 24-10-8-10 8Z"/><path d="m18 5 0 16m36-16v16M90 5v16m36-16v16m36-16v16"/></svg>;
}
export function Bloom({ className = "" }: { className?: string }) { return <Songket className={className}/>; }
export function Seal() { return <svg className="sk-seal" viewBox="0 0 48 48" fill="none" stroke="currentColor" aria-hidden="true"><path d="m24 3 6 7 9 1 1 9 5 4-5 6-1 9-9 1-6 5-6-5-9-1-1-9-5-6 5-4 1-9 9-1 6-7Z"/><path d="m24 13 11 11-11 11-11-11 11-11Z"/><circle cx="24" cy="24" r="4"/></svg>; }
export function Flourish() { return <svg className="sk-flourish" viewBox="0 0 100 18" fill="none" stroke="currentColor" aria-hidden="true"><path d="M3 9h32m30 0h32M39 9l6-5 5 5-5 5-6-5Zm11 0 5-5 6 5-6 5-5-5Z"/></svg>; }
export function LineIcon({kind="leaf"}:{kind?:string}) {
  const paths:Record<string,string>={gift:"M5 17h30v7H5v-7Zm3 7v11h24V24M20 17v18M20 17C3 18 8 1 17 9l3 8Zm0 0c17 1 12-16 3-8l-3 8Z",camera:"M6 13h9l3-4h7l3 4h6v19H6V13Zm14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z",transport:"M7 14h26v15H7V14Zm4 0 3-7h12l3 7M5 23h30M12 29v5m16-5v5M12 19h1m14 0h1",hotel:"M5 33V14m30 19V14M5 27h30M10 21v-7h20v7M5 21h30",leaf:"M9 32C9 13 18 7 31 6c0 18-8 27-22 26Zm0 0L26 12"};
  return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]??paths.leaf}/></svg>;
}
