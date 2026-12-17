import type { CSSProperties, ReactNode } from "react";
import type { InvitationConfig } from "../lib/config-types";
import { asset } from "../lib/presentation.mjs";
import Photo from "./Photo";

/** Eloise artwork: gold vector frames and dividers, AI-rendered ivory roses and a wax seal, packaged as WebP. */
export const art = (file: string) => asset(`images/arum/${file}`);
type ArtProps = { className?: string; reveal?: string; delay?: number; style?: CSSProperties };
const motion = (reveal?: string, delay?: number) => ({ ...(reveal ? { "data-ar-reveal": reveal } : {}), ...(delay !== undefined ? { "data-ar-delay": String(delay) } : {}) });
function Art({ file, width, height, className = "", reveal, delay, style, eager = false }: ArtProps & { file: string; width: number; height: number; eager?: boolean }) {
  return <img className={className} style={style} src={art(file)} width={width} height={height} alt="" aria-hidden="true" loading={eager ? "eager" : "lazy"} decoding="async" {...motion(reveal, delay)}/>;
}

export type CornerPosition = "tl" | "tr" | "bl" | "br";
/** One rose-and-eucalyptus corner, turned in CSS to dress any corner. Placement lives on the wrapper so the sway can own `transform`. */
export function Corner({ position, className = "", reveal, delay, eager = false }: ArtProps & { position: CornerPosition; eager?: boolean }) {
  return <span className={`ar-corner ar-corner-${position} ${className}`} aria-hidden="true" {...motion(reveal, delay)}><img src={art("corner.webp")} alt="" width="640" height="644" loading={eager ? "eager" : "lazy"} decoding="async"/></span>;
}
/** A horizontal cluster of ivory roses, wax flowers and gilded leaves. */
export function FloralCluster({ className = "", reveal, delay, flip = false, eager = false }: ArtProps & { flip?: boolean; eager?: boolean }) {
  return <span className={`ar-cluster ${flip ? "ar-flip" : ""} ${className}`} aria-hidden="true" {...motion(reveal, delay)}><img src={art("floral-cluster.webp")} alt="" width="1000" height="375" loading={eager ? "eager" : "lazy"} decoding="async"/></span>;
}
/** The gold wax seal pressed with a single flower. */
export const Seal = (props: ArtProps) => <Art file="seal.webp" width={360} height={367} {...props} className={`ar-seal-art ${props.className ?? ""}`}/>;
/** A plain gold wax seal with the couple's initials pressed into it as live text. */
export function InitialSeal({ couple, className = "", reveal, delay }: ArtProps & { couple: InvitationConfig["couple"] }) {
  return <span className={`ar-initial-seal ${className}`} aria-hidden="true" {...motion(reveal, delay)}><img src={art("seal-plain.webp")} alt="" width="360" height="361" loading="lazy" decoding="async"/><b>{couple.bride.name.slice(0, 1)}<i>{couple.groom.name.slice(0, 1)}</i></b></span>;
}
/** A tall ivory rose stem; placement on the wrapper, sway on the image. */
export function FloralSpray({ className = "", reveal, delay, flip = false }: ArtProps & { flip?: boolean }) {
  return <span className={`ar-spray ${flip ? "ar-flip" : ""} ${className}`} aria-hidden="true" {...motion(reveal, delay)}><img src={art("floral-spray.webp")} alt="" width="520" height="879" loading="lazy" decoding="async"/></span>;
}
/** A gold landscape (3:2) frame; whatever is passed in fills the window behind the frame. */
export function LandscapeFrame({ children, className = "", reveal, delay }: ArtProps & { children?: ReactNode }) {
  return <div className={`ar-landscape ${className}`} {...motion(reveal, delay)}><div className="ar-landscape-window">{children}</div><Art file="frame-landscape.webp" width={960} height={640} className="ar-landscape-frame"/></div>;
}
/** A gold double-line arch; whatever is passed in fills the window behind the frame. */
export function ArchFrame({ children, className = "", reveal, delay, eager = false }: ArtProps & { children?: ReactNode; eager?: boolean }) {
  return <div className={`ar-arch ${className}`} {...motion(reveal, delay)}><div className="ar-arch-window">{children}</div><Art file="frame-arch.webp" width={720} height={1280} eager={eager} className="ar-arch-frame"/></div>;
}
/** A gold oval portrait frame with a rose spray; the groom's is mirrored so the sprays face each other. */
export function OvalPortrait({ src, alt, mirror = false }: { src: string; alt: string; mirror?: boolean }) {
  return <figure className={`ar-oval ${mirror ? "ar-oval-mirror" : ""}`}><div className="ar-oval-window"><Photo src={src} alt={alt}/></div><Art file="frame-oval.webp" width={620} height={799} className="ar-oval-frame"/></figure>;
}
/** Falling blush petals and eucalyptus leaves. */
export function Petals({ count = 12, className = "" }: { count?: number; className?: string }) {
  return <span className={`ar-petals ${className}`} data-ar-ambient aria-hidden="true">{Array.from({ length: count }, (_, index) => <i key={index} className={index % 3 === 2 ? "ar-leaf" : undefined} style={{ "--x": `${(index * 41 + 7) % 100}%`, "--s": `${8 + (index % 4) * 3}px`, "--d": `${11 + (index % 5) * 2.4}s`, "--p": `${-(index * 1.9)}s`, "--r": `${(index % 2 ? 1 : -1) * (160 + index * 23)}deg` } as CSSProperties}/>)}</span>;
}
export function SectionHeading({ title, kicker }: { title: string; kicker?: string }) {
  return <header className="ar-section-heading" data-ar-motion-skip>{kicker && <p className="ar-kicker" data-ar-reveal="up" data-ar-delay="0">{kicker}</p>}<h2 data-ar-reveal="zoom-in" data-ar-delay="150">{title}</h2><Flourish reveal="zoom-out" delay={450}/></header>;
}
/** The gold scroll divider. */
export function Flourish({ className = "", reveal, delay }: ArtProps) {
  return <Art file="gold-swirl.webp" width={740} height={48} className={`ar-flourish ${className}`} reveal={reveal} delay={delay}/>;
}
export function Monogram({ couple }: { couple: InvitationConfig["couple"] }) { return <span className="ar-monogram" aria-hidden="true">{couple.bride.name.slice(0, 1)}<i>&amp;</i>{couple.groom.name.slice(0, 1)}</span>; }
export type IconKind = "suit" | "dress" | "gift" | "map" | "calendar" | "clock" | "car" | "hotel" | "note" | "camera" | "envelope";
/** Painted Eloise line icons: brown strokes with gold accents. */
export function Icon({ kind, className = "" }: { kind: IconKind; className?: string }) {
  return <Art file={`ic-${kind}.webp`} width={240} height={240} className={`ar-icon ar-icon-${kind} ${className}`}/>;
}
