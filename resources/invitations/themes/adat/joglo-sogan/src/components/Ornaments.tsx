import type { CSSProperties } from "react";
import type { InvitationConfig } from "../lib/config-types";
import { asset } from "../lib/presentation.mjs";
import Photo from "./Photo";

export const art = (file: string) => asset(`images/sogan/${file}`);
type ArtProps = { className?: string; reveal?: string; delay?: number };
const motion = (reveal?: string, delay?: number) => ({ ...(reveal ? { "data-jg-reveal": reveal } : {}), ...(delay !== undefined ? { "data-jg-delay": String(delay) } : {}) });
function Art({ file, width, height, className = "", reveal, delay, eager = false }: ArtProps & { file: string; width: number; height: number; eager?: boolean }) {
  return <img className={className} src={art(file)} width={width} height={height} alt="" aria-hidden="true" loading={eager ? "eager" : "lazy"} decoding="async" {...motion(reveal, delay)}/>;
}
export function Gunungan({ className = "", reveal, delay }: ArtProps) {
  return <span className={`jg-gunungan ${className}`} aria-hidden="true" {...motion(reveal, delay)}><Art file="painted/gunungan-sudut.webp" width={600} height={900}/></span>;
}
export const GununganLace = (props: ArtProps) => <Art file="gunungan-lace.webp" width={600} height={840} {...props} className={`jg-gunungan-lace ${props.className ?? ""}`}/>;
export const Floral = (props: ArtProps) => <Art file="painted/rangkaian-mawar.webp" width={1600} height={480} {...props} className={`jg-floral ${props.className ?? ""}`}/>;
export const Gebyok = (props: ArtProps) => <Art file="painted/gebyok-atas.webp" width={1200} height={360} eager {...props} className={`jg-gebyok ${props.className ?? ""}`}/>;
export const KembarMayang = (props: ArtProps) => <Art file="kembar-mayang.webp" width={420} height={760} {...props} className={`jg-kembar-mayang ${props.className ?? ""}`}/>;
export const Divider = (props: ArtProps) => <Art file="divider.webp" width={900} height={110} {...props} className={`jg-divider ${props.className ?? ""}`}/>;
export const Lantern = (props: ArtProps) => <Art file="lantern.webp" width={300} height={570} {...props} className={`jg-lantern ${props.className ?? ""}`}/>;
/** Pale sepia tree mass that frames a scene from one side; the right side is its mirror. */
export function Pepohonan({ side, className = "", reveal, delay }: ArtProps & { side: "left" | "right" }) {
  return <span className={`jg-trees jg-trees-${side} ${className}`} aria-hidden="true" {...motion(reveal, delay)}><img src={art("pepohonan.webp")} alt="" width="640" height="1500" loading="lazy" decoding="async"/></span>;
}
export const Mountains = (props: ArtProps) => <Art file="painted/latar-joglo.webp" width={1024} height={1536} eager {...props} className={`jg-mountains ${props.className ?? ""}`}/>;
/** A corner bouquet swings in from its corner like the reference's rotateInDown, then sways. */
export function CornerBouquet({ side, className = "" }: { side: "left" | "right"; className?: string }) {
  return <span className={`jg-corner-bouquet jg-corner-bouquet-${side} ${className}`} aria-hidden="true" data-jg-reveal={side === "left" ? "rotate-left" : "rotate-right"}><img src={art("corner-bouquet.webp")} alt="" width="640" height="640" loading="lazy" decoding="async"/></span>;
}
/** The surya mandala turns slowly behind dates and names. */
export function Surya({ className = "" }: { className?: string }) {
  return <span className={`jg-surya ${className}`} aria-hidden="true" data-jg-ambient><img src={art("surya.webp")} alt="" width="600" height="600" loading="lazy" decoding="async"/></span>;
}
/** Butterfly with independently flapping wings. */
export function Kupu({ className = "", style }: { className?: string; style?: CSSProperties }) {
  const wing = (d: string, d2: string) => <><path d={d} fill="url(#jg-kupu-a)" stroke="#5C3A20" strokeWidth="1.6"/><path d={d2} fill="url(#jg-kupu-b)" stroke="#5C3A20" strokeWidth="1.6"/></>;
  return <svg className={`jg-kupu ${className}`} style={style} viewBox="0 0 100 96" aria-hidden="true">
    <defs><linearGradient id="jg-kupu-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F3DDA8"/><stop offset="1" stopColor="#B48644"/></linearGradient><linearGradient id="jg-kupu-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C99B57"/><stop offset="1" stopColor="#7A5426"/></linearGradient></defs>
    <g className="jg-wing jg-wing-left">{wing("M50 48 C 22 4 0 18 8 38 C 14 54 34 56 50 48 Z","M50 52 C 30 60 22 82 34 86 C 44 88 48 70 50 52 Z")}<circle cx="22" cy="31" r="4" fill="#FBF3E2"/></g>
    <g className="jg-wing jg-wing-right">{wing("M50 48 C 78 4 100 18 92 38 C 86 54 66 56 50 48 Z","M50 52 C 70 60 78 82 66 86 C 56 88 52 70 50 52 Z")}<circle cx="78" cy="31" r="4" fill="#FBF3E2"/></g>
    <path d="M50 34 V 74" stroke="#3E2617" strokeWidth="4" strokeLinecap="round"/><path d="M50 36 q -6 -14 -14 -18 M50 36 q 6 -14 14 -18" stroke="#3E2617" strokeWidth="1.4" fill="none"/>
  </svg>;
}
/** The painted white dove gliding across the sky; the image itself rides a slow wingbeat. */
export function Dove({ className = "" }: { className?: string }) {
  return <span className={`jg-dove ${className}`} aria-hidden="true"><Art file="painted/burung-tunggal.webp" width={300} height={232} className="jg-dove-art"/></span>;
}
/** The painted trio of doves that crosses the sky as the gateway fades. */
export function DoveFlock({ className = "" }: { className?: string }) {
  return <span className={`jg-dove jg-dove-flock ${className}`} aria-hidden="true"><Art file="painted/burung-trio.webp" width={600} height={315} eager className="jg-dove-art"/></span>;
}
/** Floating dust motes, like the reference's particle field. */
export function Particles({ count = 18, className = "" }: { count?: number; className?: string }) {
  return <span className={`jg-particles ${className}`} aria-hidden="true">{Array.from({ length: count }, (_, index) => <i key={index} style={{ "--x": `${(index * 37) % 100}%`, "--y": `${(index * 53) % 100}%`, "--s": `${2 + (index % 4)}px`, "--d": `${9 + (index % 5) * 2.5}s`, "--p": `${-(index * 1.7)}s` } as CSSProperties}/>)}</span>;
}
export function HeritageArt({ kind = "joglo", className = "", eager = false }: { kind?: "joglo" | "gunungan" | "floral"; className?: string; eager?: boolean }) {
  if (kind === "gunungan") return <Gunungan className={className}/>;
  if (kind === "floral") return <Floral className={className}/>;
  return <Art file="painted/pendopo-joglo.webp" width={1000} height={640} className={`jg-palace ${className}`} eager={eager}/>;
}
export function FramedPhoto({ src, alt, eager = false }: { src: string; alt: string; eager?: boolean }) {
  return <div className="jg-framed-photo"><div className="jg-photo-window"><Photo src={src} alt={alt} eager={eager}/></div></div>;
}
export function SectionHeading({ title }: { title: string }) { return <header className="jg-section-heading" data-jg-motion-skip><Gunungan className="jg-heading-gunungan" reveal="zoom" delay={0}/><h2 data-jg-reveal="zoom" data-jg-delay="100">{title}</h2><Divider className="jg-heading-divider" reveal="down" delay={100}/></header>; }
export function Monogram({ couple }: { couple: InvitationConfig["couple"] }) { return <span className="jg-monogram" aria-hidden="true">{couple.bride.name.slice(0,1)}<i>&amp;</i>{couple.groom.name.slice(0,1)}</span>; }
export function Batik({className=""}:{className?:string}) {
  return <svg className={`jg-batik ${className}`} viewBox="0 0 180 40" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">{[18,54,90,126,162].map(x=><g key={x} transform={`translate(${x},20)`}><ellipse cx="-6" cy="-6" rx="4" ry="8" transform="rotate(-45 -6 -6)"/><ellipse cx="6" cy="-6" rx="4" ry="8" transform="rotate(45 6 -6)"/><ellipse cx="-6" cy="6" rx="4" ry="8" transform="rotate(45 -6 6)"/><ellipse cx="6" cy="6" rx="4" ry="8" transform="rotate(-45 6 6)"/><circle r="1.5"/></g>)}</svg>;
}
export function Bloom({ className = "" }: { className?: string }) { return <Batik className={className}/>; }
export function Seal() { return <svg className="jg-seal" viewBox="0 0 48 48" fill="none" stroke="currentColor" aria-hidden="true"><path d="m24 3 6 7 9 1 1 9 5 4-5 6-1 9-9 1-6 5-6-5-9-1-1-9-5-6 5-4 1-9 9-1 6-7Z"/><path d="m24 13 11 11-11 11-11-11 11-11Z"/><circle cx="24" cy="24" r="4"/></svg>; }
export function Flourish() { return <svg className="jg-flourish" viewBox="0 0 100 18" fill="none" stroke="currentColor" aria-hidden="true"><path d="M3 9h32m30 0h32M39 9l6-5 5 5-5 5-6-5Zm11 0 5-5 6 5-6 5-5-5Z"/></svg>; }
export function LineIcon({kind="leaf"}:{kind?:string}) {
  const paths:Record<string,string>={gift:"M5 17h30v7H5v-7Zm3 7v11h24V24M20 17v18M20 17C3 18 8 1 17 9l3 8Zm0 0c17 1 12-16 3-8l-3 8Z",camera:"M6 13h9l3-4h7l3 4h6v19H6V13Zm14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z",transport:"M7 14h26v15H7V14Zm4 0 3-7h12l3 7M5 23h30M12 29v5m16-5v5M12 19h1m14 0h1",hotel:"M5 33V14m30 19V14M5 27h30M10 21v-7h20v7M5 21h30",leaf:"M9 32C9 13 18 7 31 6c0 18-8 27-22 26Zm0 0L26 12"};
  return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]??paths.leaf}/></svg>;
}
