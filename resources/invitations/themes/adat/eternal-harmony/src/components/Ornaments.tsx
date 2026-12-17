import { useId, type CSSProperties } from "react";
import { asset } from "../lib/presentation.mjs";
import assets from "../../assets.manifest.json";

export type ArtName = "gate-left"|"gate-right"|"moon-frame"|"lattice-frame"|"lattice-corner"|"peony-left"|"peony-right"|"crane-pair"|"cloud-divider"|"tea-set"|"lantern"|"hongbao"|"ink-landscape"|"ink-mountains"|"xiangyun"|"plum-branch"|"floral-corner-left"|"floral-corner-right"|"lotus-cluster"|"gold-pine";
/** AOS effect names, with AOS's own offsets: fade 100px, zoom-in from .6, zoom-out from 1.2. */
export type Reveal = "fade-up"|"fade-down"|"fade-left"|"fade-right"|"fade-up-left"|"fade-up-right"|"fade-down-right"|"zoom-in"|"zoom-in-up"|"zoom-in-down"|"zoom-in-left"|"zoom-out"|"zoom-out-up"|"zoom-out-down";
/**
 * Opt-in reveal, written the way the reference writes data-aos: effect, duration and delay in ms.
 * `sway` is the reference's "goyang" (±3°, alternate): 3, 4 or 5 seconds; true means 4.
 */
export type Motion = {reveal?:Reveal;duration?:number;delay?:number;sway?:boolean|3|4|5};
export const motionProps=({reveal,duration,delay,sway}:Motion)=>({"data-eh-reveal":reveal,"data-eh-duration":duration,"data-eh-delay":delay,"data-eh-ambient":sway?String(sway===true?4:sway):undefined});
/** One AOS step for a pair of matching ornaments: the second follows the first by `gap`. */
type Pair = {reveal?:Reveal;duration?:number;delay?:number;gap?:number};

/** File and native size come from assets.manifest.json, so a re-rendered painting replaces its stand-in without code changes. */
const ART=Object.fromEntries(assets.assets.map(entry=>[entry.id,entry])) as unknown as Record<ArtName,{file:string;width:number;height:number}>;
export const ART_SIZE=Object.fromEntries(Object.entries(ART).map(([id,entry])=>[id,[entry.width,entry.height]])) as Record<ArtName,[number,number]>;

/** Decorative artwork: empty alt, lazy unless it belongs to the first screen. */
export function Art({name,className="",eager=false,style,...motion}:{name:ArtName;className?:string;eager?:boolean;style?:CSSProperties}&Motion) {
  const {file,width,height}=ART[name];
  const image=<img className={motion.sway?"eh-art-sway":undefined} src={asset(file)} width={width} height={height} alt="" aria-hidden="true" loading={eager?"eager":"lazy"} decoding="async" draggable={false}/>;
  return <span className={`eh-art eh-art-${name} ${className}`} style={style} aria-hidden="true" {...motionProps(motion)}>{image}</span>;
}

/**
 * 囍 drawn as strokes, so the seal never depends on a CJK font being installed.
 * Two 喜 characters share the centre, inside a thin ring.
 */
export function DoubleHappiness({className="",ring=true}:{className?:string;ring?:boolean}) {
  const character="M9 14h20M19 8v12M7 20h24M11 25h16v8H11zM13 37l3 3M25 37l-3 3M7 43h24M11 47h16v8H11z";
  return <svg className={`eh-xi ${className}`} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" aria-hidden="true">
    {ring&&<><circle cx="32" cy="32" r="30.5" strokeWidth="1"/><circle cx="32" cy="32" r="28" strokeWidth=".6" strokeDasharray="1.2 2.4"/></>}
    <g transform="translate(6.5 1) scale(.8)"><path d={character}/><path d={character} transform="translate(25 0)"/></g>
  </svg>;
}

/** Greek-key (huiwen) band; the pattern repeats at any width and follows currentColor. */
export function GreekKey({className=""}:{className?:string}) {
  const id=useId().replace(/:/g,"");
  return <svg className={`eh-key ${className}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs><pattern id={`k${id}`} width="24" height="20" patternUnits="userSpaceOnUse"><path d="M0 16.5h17.5v-13h-12v9h7.5v-4.5h-3.5M17.5 16.5H24" fill="none" stroke="currentColor" strokeWidth="1.6"/></pattern></defs>
    <rect width="100%" height="20" fill={`url(#k${id})`}/>
  </svg>;
}

/** Endless-knot divider between hairlines, used under every heading. */
export function KnotDivider({className="",...motion}:{className?:string}&Motion) {
  return <svg className={`eh-knot ${className}`} viewBox="0 0 200 24" fill="none" stroke="currentColor" aria-hidden="true" {...motionProps(motion)}>
    <path d="M4 12h70M126 12h70" strokeWidth=".8"/><path d="M74 12l4-3 4 3-4 3zM118 12l4-3 4 3-4 3z" fill="currentColor" stroke="none"/>
    <path d="M100 2l10 10-10 10-10-10zM95 7l10 10M105 7l-10 10M88 12h-4M112 12h4" strokeWidth="1.3"/>
    <circle cx="100" cy="12" r="1.6" fill="currentColor" stroke="none"/>
  </svg>;
}

/** Seigaiha fan: concentric waves clipped to a half disc. */
export function SeigaihaFan({className="",...motion}:{className?:string}&Motion) {
  const id=useId().replace(/:/g,"");
  return <svg className={`eh-fan ${className}`} viewBox="0 0 240 128" aria-hidden="true" {...motionProps(motion)}>
    <defs>
      <pattern id={`w${id}`} width="24" height="12" patternUnits="userSpaceOnUse"><g fill="none" stroke="currentColor" strokeWidth="1"><circle cx="12" cy="12" r="11"/><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="4"/><circle cx="0" cy="6" r="11"/><circle cx="24" cy="6" r="11"/></g></pattern>
      <clipPath id={`c${id}`}><path d="M8 120a112 112 0 0 1 224 0z"/></clipPath>
    </defs>
    <g clipPath={`url(#c${id})`}><rect width="240" height="128" fill="var(--surface)"/><rect width="240" height="128" fill={`url(#w${id})`} opacity=".85"/></g>
    <path d="M8 120a112 112 0 0 1 224 0zM44 120a76 76 0 0 1 152 0" fill="none" stroke="currentColor" strokeWidth="1.6"/>
    <path d="M4 124h232" stroke="currentColor" strokeWidth="1"/>
  </svg>;
}

export function CloudDivider({className="",...motion}:{className?:string}&Motion) {
  return <Art name="cloud-divider" className={`eh-divider ${className}`} {...motion}/>;
}

/** Reference headings: title zoom-in 1000, divider fade-up 1000/800, lead fade-up 1000. */
export function SectionTitle({title,lead,tone="light",reveal="zoom-in",duration=1000}:{title:string;lead?:string;tone?:"light"|"dark";reveal?:Reveal;duration?:number}) {
  return <header className={`eh-title eh-title-${tone}`}><h2 {...motionProps({reveal,duration})}>{title}</h2><KnotDivider reveal="fade-up" duration={1000} delay={800}/>{lead&&<p className="eh-lead" {...motionProps({reveal:"fade-up",duration:1000})}>{lead}</p>}</header>;
}

export function LatticeCorners({className="",reveal="zoom-in",duration=1000,delay=500,gap=0}:{className?:string}&Pair) {
  return <div className={`eh-corners ${className}`} aria-hidden="true"><Art name="lattice-corner" className="eh-corner eh-corner-start" reveal={reveal} duration={duration} delay={delay}/><Art name="lattice-corner" className="eh-corner eh-corner-end" reveal={reveal} duration={duration} delay={delay+gap}/></div>;
}

/** A pair of peony sprays at the foot of a composition. */
export function Peonies({className="",reveal="zoom-in",duration=2500,delay=800,gap=500,sway=5}:{className?:string;sway?:Motion["sway"]}&Pair) {
  return <div className={`eh-peonies ${className}`} aria-hidden="true"><Art name="peony-left" className="eh-peony eh-peony-start" reveal={reveal} duration={duration} delay={delay} sway={sway}/><Art name="peony-right" className="eh-peony eh-peony-end" reveal={reveal} duration={duration} delay={delay+gap} sway={sway}/></div>;
}

/** Full corner bouquets (peony and chrysanthemum) that frame a photograph's lower corners. */
export function FloralCorners({className="",duration=2500,delay=800,gap=500,sway=4}:{className?:string;sway?:Motion["sway"]}&Pair) {
  return <div className={`eh-florals ${className}`} aria-hidden="true"><Art name="floral-corner-left" className="eh-floral eh-floral-start" reveal="fade-up-right" duration={duration} delay={delay} sway={sway}/><Art name="floral-corner-right" className="eh-floral eh-floral-end" reveal="fade-up-left" duration={duration} delay={delay+gap} sway={sway}/></div>;
}

/**
 * Silk lanterns dropping in with zoom-in-down, as the reference's Orn-19/Orn-21 do. They do not sway there.
 * `delays` lists one delay per lantern: two hang at the edges, a third and fourth hang further in.
 */
export function Lanterns({className="",duration=2500,delays=[2300,2600]}:{className?:string;duration?:number;delays?:number[]}) {
  const places=["start","end","inner-start","inner-end"];
  return <div className={`eh-lanterns ${className}`} aria-hidden="true">
    {delays.slice(0,4).map((delay,index)=><Art key={index} name="lantern" className={`eh-lantern eh-lantern-${places[index]}`} reveal="zoom-in-down" duration={duration} delay={delay}/>)}
  </div>;
}

/** Initials seal used when a photograph is missing. */
export function NameSeal({first,second}:{first:string;second:string}) {
  return <span className="eh-name-seal" aria-hidden="true"><DoubleHappiness ring={false}/><span>{Array.from(first.trim())[0]??""}<i>&amp;</i>{Array.from(second.trim())[0]??""}</span></span>;
}

type IconKind = "calendar"|"pin"|"copy"|"play"|"camera"|"share"|"download"|"transport"|"hotel"|"note"|"rings"|"suit"|"dress"|"gift"|"chevron";
export function LineIcon({kind}:{kind:IconKind}) {
  const paths:Record<IconKind,string>={
    calendar:"M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",pin:"M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
    copy:"M9 9h11v11H9zM5 15H4V4h11v1",play:"M8 5v14l11-7z",camera:"M4 8h4l2-3h4l2 3h4v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
    share:"M12 3v12M7 8l5-5 5 5M5 13v7h14v-7",download:"M12 3v12M7 10l5 5 5-5M5 20h14",transport:"M5 16V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v9M4 16h16v3H4zM7 19v2M17 19v2M5 11h14",
    hotel:"M3 20V6M21 20v-7M3 13h18M7 13V9h6v4",note:"M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5",
    rings:"M9 21a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM15 18a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM10 5l2-2 2 2-2 2z",
    suit:"M8 3l4 5 4-5M8 3L4 6l1 15h14l1-15-4-3M12 8v13M10 11h4M9 15l-2-3M15 15l2-3",
    dress:"M9 3h6M10 3l-1 5h6l-1-5M9 8l-4 13h14L15 8M9 8c1 1.5 5 1.5 6 0",
    gift:"M4 10h16v11H4zM3 6h18v4H3zM12 6v15M12 6c-1-3-5-4-5-1.5S12 6 12 6Zm0 0c1-3 5-4 5-1.5S12 6 12 6Z",
    chevron:"M6 9l6 6 6-6",
  };
  return <svg className="eh-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]}/></svg>;
}
