import type { InvitationConfig } from "../lib/config-types";
import { asset } from "../lib/presentation.mjs";
import Photo from "./Photo";

export function InkArt({ kind = "pavilion", className = "" }: { kind?: "pavilion" | "tree" | "botanical"; className?: string }) {
  return <img className={`bv-ink-art bv-ink-${kind} ${className}`} src={asset(`images/ink-${kind}.webp`)} width="960" height="960" alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}
export function FramedPhoto({ src, alt, eager = false }: { src: string; alt: string; eager?: boolean }) {
  return <div className="bv-framed-photo"><div className="bv-photo-window"><Photo src={src} alt={alt} eager={eager}/></div><span className="bv-frame-stroke" aria-hidden="true"/></div>;
}
export function SectionHeading({ title }: { title: string }) { return <div className="bv-section-heading"><h2>{title}</h2><Flourish/></div>; }
export function Monogram({ couple }: { couple: InvitationConfig["couple"] }) { return <span className="bv-monogram" aria-hidden="true">{couple.bride.name.slice(0,1)}<i>&amp;</i>{couple.groom.name.slice(0,1)}</span>; }
export function Bloom({ className = "" }: { className?: string }) { return <InkArt kind="botanical" className={className}/>; }
export function Seal() { return <svg className="bv-seal" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth=".9" aria-hidden="true"><path d="M7 30c10-17 16-19 26-23M13 23C2 18 9 9 15 14c4 3 2 6-2 9Zm6-5C14 7 23 3 26 9c2 4-3 8-7 9Zm2-2c10-4 17 4 10 7-5 2-8-3-10-7ZM12 24c10-4 13 7 7 8-5 1-7-4-7-8Z"/></svg>; }
export function Flourish() { return <svg className="bv-flourish" viewBox="0 0 100 20" fill="none" stroke="currentColor" strokeWidth=".8" aria-hidden="true"><path className="bv-flourish-ink" pathLength="1" d="M4 11c14-2 25 1 37-1m18 0c12-1 24 1 37-1M45 10l5-4 5 4-5 4-5-4Z"/></svg>; }
export function LineIcon({kind="leaf"}:{kind?:string}) {
 const paths:Record<string,string>={gift:"M5 17h30v7H5v-7Zm3 7v11h24V24M20 17v18M20 17C3 18 8 1 17 9l3 8Zm0 0c17 1 12-16 3-8l-3 8Z",camera:"M6 13h9l3-4h7l3 4h6v19H6V13Zm14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z",transport:"M7 14h26v15H7V14Zm4 0 3-7h12l3 7M5 23h30M12 29v5m16-5v5M12 19h1m14 0h1",hotel:"M5 33V14m30 19V14M5 27h30M10 21v-7h20v7M5 21h30",leaf:"M9 32C9 13 18 7 31 6c0 18-8 27-22 26Zm0 0L26 12"};
 return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]??paths.leaf}/></svg>;
}
