import type { InvitationConfig } from "../lib/config-types";
import { asset } from "../lib/presentation.mjs";
import Photo from "./Photo";

export function IndigoFrame({className=""}:{className?:string}) { return <img className={`sp-indigo-frame ${className}`} src={asset("images/indigo-frame.svg")} width="390" height="800" alt="" aria-hidden="true"/>; }
export function BotanicalSprig({className=""}:{className?:string}) { return <img className={`sp-botanical ${className}`} src={asset("images/pasundan-melati-v2.webp")} width="750" height="1000" alt="" aria-hidden="true" loading="lazy" decoding="async"/>; }
export function Peacock({className=""}:{className?:string}) { return <img className={`sp-peacock ${className}`} src={asset("images/pasundan-merak-v2.webp")} width="800" height="600" alt="" aria-hidden="true" loading="lazy" decoding="async"/>; }
export function Floral({ className = "" }: { className?: string }) {
  return <img className={`sp-floral ${className}`} src={asset("images/peacock-garden.webp")} width="1000" height="667" alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}
export function HeritageArt({ kind = "lake", className = "" }: { kind?: "lake" | "frame" | "floral"; className?: string }) {
  if (kind === "frame") return <IndigoFrame className={className}/>;
  if (kind === "floral") return <Peacock className={className}/>;
  return <img className={`sp-palace ${className}`} src={asset("images/pasundan-lake.webp")} width="1024" height="1536" alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}
export function FramedPhoto({ src, alt, eager = false }: { src: string; alt: string; eager?: boolean }) {
  return <div className="sp-framed-photo"><div className="sp-photo-window"><Photo src={src} alt={alt} eager={eager}/></div></div>;
}
export function SectionHeading({ title }: { title: string }) { return <header className="sp-section-heading"><h2>{title}</h2><Flourish/></header>; }
export function Monogram({ couple }: { couple: InvitationConfig["couple"] }) { return <span className="sp-monogram" aria-hidden="true">{couple.bride.name.slice(0,1)}<i>&amp;</i>{couple.groom.name.slice(0,1)}</span>; }
export function Batik({className=""}:{className?:string}) {
  return <svg className={`sp-batik ${className}`} viewBox="0 0 180 40" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">{[18,54,90,126,162].map(x=><g key={x} transform={`translate(${x},20)`}><ellipse cx="-6" cy="-6" rx="4" ry="8" transform="rotate(-45 -6 -6)"/><ellipse cx="6" cy="-6" rx="4" ry="8" transform="rotate(45 6 -6)"/><ellipse cx="-6" cy="6" rx="4" ry="8" transform="rotate(45 -6 6)"/><ellipse cx="6" cy="6" rx="4" ry="8" transform="rotate(-45 6 6)"/><circle r="1.5"/></g>)}</svg>;
}
export function Bloom({ className = "" }: { className?: string }) { return <Batik className={className}/>; }
export function Seal() { return <svg className="sp-seal" viewBox="0 0 48 48" fill="none" stroke="currentColor" aria-hidden="true"><path d="m24 3 6 7 9 1 1 9 5 4-5 6-1 9-9 1-6 5-6-5-9-1-1-9-5-6 5-4 1-9 9-1 6-7Z"/><path d="m24 13 11 11-11 11-11-11 11-11Z"/><circle cx="24" cy="24" r="4"/></svg>; }
export function Flourish() { return <svg className="sp-flourish" viewBox="0 0 100 18" fill="none" stroke="currentColor" aria-hidden="true"><path d="M3 9h32m30 0h32M39 9l6-5 5 5-5 5-6-5Zm11 0 5-5 6 5-6 5-5-5Z"/></svg>; }
export function LineIcon({kind="leaf"}:{kind?:string}) {
  const paths:Record<string,string>={gift:"M5 17h30v7H5v-7Zm3 7v11h24V24M20 17v18M20 17C3 18 8 1 17 9l3 8Zm0 0c17 1 12-16 3-8l-3 8Z",camera:"M6 13h9l3-4h7l3 4h6v19H6V13Zm14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z",transport:"M7 14h26v15H7V14Zm4 0 3-7h12l3 7M5 23h30M12 29v5m16-5v5M12 19h1m14 0h1",hotel:"M5 33V14m30 19V14M5 27h30M10 21v-7h20v7M5 21h30",leaf:"M9 32C9 13 18 7 31 6c0 18-8 27-22 26Zm0 0L26 12"};
  return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]??paths.leaf}/></svg>;
}
