import type { InvitationConfig } from "../lib/config-types";
import { asset } from "../lib/presentation.mjs";
import Photo from "./Photo";

export function ImperialArt({kind,className=""}:{kind:"canopy"|"frame";className?:string}) {
  const file=kind==="canopy"?"plum-lantern-header-v2.webp":"plum-photo-corner-v2.webp";
  if(kind==="canopy")return <span className={`lx-art lx-art-canopy ${className}`} aria-hidden="true">
    <img className="lx-canopy-branch" src={asset(`images/${file}`)} width={1200} height={400} alt="" loading="lazy" decoding="async"/>
    <img className="lx-canopy-lantern" src={asset(`images/${file}`)} width={1200} height={400} alt="" loading="lazy" decoding="async"/>
    <span className="lx-plum-petals">{[0,1,2,3].map(index=><svg key={index} className="lx-plum-petal" viewBox="0 0 18 24" fill="currentColor" aria-hidden="true"><path d="M9 1C-1 5-2 16 8 23c10-4 13-16 1-22Z"/></svg>)}</span>
  </span>;
  return <img className={`lx-art lx-art-${kind} ${className}`} src={asset(`images/${file}`)} width={480} height={480} alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}

export function FramedPhoto({src,alt,eager=false}:{src:string;alt:string;eager?:boolean}) {
  return <div className="lx-framed-photo"><div className="lx-photo-window"><Photo src={src} alt={alt} eager={eager}/></div><ImperialArt kind="frame"/></div>;
}

export function SectionHeading({title}:{title:string}) {
  return <div className="lx-section-heading"><Seal/><h2>{title}</h2><Flourish/></div>;
}

export function Monogram({couple}:{couple:InvitationConfig["couple"]}) {
  return <span className="lx-monogram" aria-hidden="true"><span>{couple.bride.name.slice(0,1)}</span><i/><span>{couple.groom.name.slice(0,1)}</span></span>;
}
export function Bloom({className=""}:{className?:string}) {
  return <img className={`lx-bloom ${className}`} src={asset("images/plum-blossom.webp")} width={500} height={750} alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}
export function Lantern({className=""}:{className?:string}) {
  return <img className={`lx-lantern ${className}`} src={asset("images/lantern.webp")} width={320} height={640} alt="" aria-hidden="true" decoding="async"/>;
}
export function Seal() {
  const strokes="M3 6h20M13 1v11M1 12h24M5 17h16v8H5zM6 29l4 4m10-4-4 4M2 36h22M5 41h16v8H5z";
  return <svg className="lx-seal" viewBox="0 0 58 52" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" aria-hidden="true"><g className="lx-seal-ink"><path d={strokes}/><path d={strokes} transform="translate(30)"/></g></svg>;
}
export function Flourish() {
  return <svg className="lx-flourish" viewBox="0 0 100 20" fill="none" stroke="currentColor" strokeWidth=".8" aria-hidden="true"><path className="lx-flourish-ink" pathLength={1} d="M4 10h32m28 0h32M50 15c-13-8-7-15 0-8 7-7 13 0 0 8Z"/></svg>;
}
export function LineIcon({kind="leaf"}:{kind?:string}) {
  const paths:Record<string,string>={ceremony:"M8 32V18l12-9 12 9v14H8Zm7 0V22h10v10M17 8h6m-3-3v8",camera:"M6 13h9l3-4h7l3 4h6v19H6V13Zm14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z",music:"M15 28V10l16-3v18M15 17l16-3M15 28c0 6-10 7-10 2s10-7 10-2Zm16-3c0 6-10 7-10 2s10-7 10-2Z",dinner:"M9 7v12m5-12v12m-10-12v12c0 6 10 6 10 0m-5 6v9m20-27c-5 0-7 9-7 14h7m0-14v27",transport:"M7 14h26v15H7V14Zm4 0 3-7h12l3 7M5 23h30M12 29v5m16-5v5M12 19h1m14 0h1",hotel:"M5 33V14m30 19V14M5 27h30M10 21v-7h20v7M5 21h30",gift:"M5 17h30v7H5v-7Zm3 7v11h24V24M20 17v18M20 17C3 18 8 1 17 9l3 8Zm0 0c17 1 12-16 3-8l-3 8Z",heart:"M20 32C-6 18 6 0 20 13c14-13 26 5 0 19Z",leaf:"M9 32C9 13 18 7 31 6c0 18-8 27-22 26Zm0 0L26 12"};
  return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]??paths.leaf}/></svg>;
}
