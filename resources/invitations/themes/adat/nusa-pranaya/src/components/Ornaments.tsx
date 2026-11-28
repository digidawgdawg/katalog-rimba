import type { InvitationConfig } from "../lib/config-types";
import { asset } from "../lib/presentation.mjs";
import Photo from "./Photo";

export function Floral({ className = "" }: { className?: string }) {
  return <img className={`np-floral ${className}`} src={asset("images/palm-engraving.webp")} width="1000" height="667" alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}
export function HeritageArt({ kind = "forest", className = "" }: { kind?: "forest" | "floral"; className?: string }) {
  if (kind === "floral") return <Floral className={className}/>;
  return <img className={`np-palace ${className}`} src={asset("images/forest-light.webp")} width="1024" height="1536" alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}
export function FramedPhoto({ src, alt, eager = false }: { src: string; alt: string; eager?: boolean }) {
  return <div className="np-framed-photo"><div className="np-photo-window"><Photo src={src} alt={alt} eager={eager}/></div></div>;
}
export function SectionHeading({ title }: { title: string }) { return <header className="np-section-heading"><h2>{title}</h2><Flourish/></header>; }
export function Monogram({ couple }: { couple: InvitationConfig["couple"] }) { return <span className="np-monogram" aria-hidden="true">{couple.bride.name.slice(0,1)}<i>&amp;</i>{couple.groom.name.slice(0,1)}</span>; }
export function Batik({className=""}:{className?:string}) {
  return <img className={`np-batik ${className}`} src={asset("images/tenun-border.svg")} width="390" height="36" alt="" aria-hidden="true"/>;
}
export function Bloom({ className = "" }: { className?: string }) { return <Batik className={className}/>; }
export function Seal() { return <svg className="np-seal" viewBox="0 0 48 48" fill="none" stroke="currentColor" aria-hidden="true"><path d="m24 3 6 7 9 1 1 9 5 4-5 6-1 9-9 1-6 5-6-5-9-1-1-9-5-6 5-4 1-9 9-1 6-7Z"/><path d="m24 13 11 11-11 11-11-11 11-11Z"/><circle cx="24" cy="24" r="4"/></svg>; }
export function Flourish() { return <svg className="np-flourish" viewBox="0 0 100 18" fill="none" stroke="currentColor" aria-hidden="true"><path d="M3 9h32m30 0h32M39 9l6-5 5 5-5 5-6-5Zm11 0 5-5 6 5-6 5-5-5Z"/></svg>; }
export function LineIcon({kind="leaf"}:{kind?:string}) {
  const paths:Record<string,string>={gift:"M5 17h30v7H5v-7Zm3 7v11h24V24M20 17v18M20 17C3 18 8 1 17 9l3 8Zm0 0c17 1 12-16 3-8l-3 8Z",camera:"M6 13h9l3-4h7l3 4h6v19H6V13Zm14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z",transport:"M7 14h26v15H7V14Zm4 0 3-7h12l3 7M5 23h30M12 29v5m16-5v5M12 19h1m14 0h1",hotel:"M5 33V14m30 19V14M5 27h30M10 21v-7h20v7M5 21h30",leaf:"M9 32C9 13 18 7 31 6c0 18-8 27-22 26Zm0 0L26 12"};
  return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]??paths.leaf}/></svg>;
}
