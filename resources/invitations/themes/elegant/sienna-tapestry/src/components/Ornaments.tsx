import { asset } from "../lib/presentation.mjs";

export function Flourish(){return <span className="st-flourish" aria-hidden="true"><svg viewBox="0 0 110 16" fill="none"><path d="M0 8h40m30 0h40M47 8l8-6 8 6-8 6zM41 8l5-4m-5 4 5 4m23-4-5-4m5 4-5 4" stroke="currentColor" strokeWidth=".8"/></svg></span>;}
export function Bloom(){return <span className="st-ink-stroke" aria-hidden="true"/>;}
export function Damask(){return <img className="st-damask" src={asset("images/sienna-damask.webp")} alt="" aria-hidden="true" width={1024} height={1024} loading="lazy" decoding="async"/>;}

export function Embroidery({kind="garland",className=""}:{kind?:"corner"|"garland";className?:string}){
  return <span className={`st-embroidery st-embroidery-${kind} ${className}`} aria-hidden="true"><img className="st-ornament-cutout" src={asset(`images/sienna-embroidered-${kind}-v2.webp`)} alt="" loading="lazy" decoding="async" draggable={false}/></span>;
}
