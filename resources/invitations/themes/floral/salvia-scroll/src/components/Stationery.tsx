import type {CSSProperties,ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

/**
 * Salvia reveal grammar, after the reference's AOS vocabulary. `reveal()` marks copy, `adorn()` the
 * greenery around it; one card opens as one (see useStoryMotion): copy first, leaves after it.
 * rise/fall travel 60px (fade-up/fade-down), left/right 60px sideways (fade-left comes from the right),
 * zoom-in grows from 60%, zoom-out settles from 120%, drop lets a hanging vine unroll from its top.
 * `at` pins an absolute delay for staged scenes like the cover.
 */
export type Kind='rise'|'fall'|'left'|'right'|'zoom-in'|'zoom-out'|'drop'|'fade';
export type Motion={'data-sv-reveal':Kind;'data-sv-role'?:'ornament';'data-sv-at'?:number};
export const reveal=(kind:Kind='rise',at?:number):Motion=>at===undefined?{'data-sv-reveal':kind}:{'data-sv-reveal':kind,'data-sv-at':at};
export const adorn=(kind:Kind='zoom-in',at?:number):Motion=>({...reveal(kind,at),'data-sv-role':'ornament'});

/**
 * Botanical, replaceable slots (transparent WebP) with their intrinsic sizes. Replace any of them with
 * a new render of the same name; keep the background transparent and the stem where it is
 * (the vine hangs from its top edge, sprigs lie horizontally).
 */
export type Art='sv-vine'|'sv-eucalyptus'|'sv-crown'|'sv-blossom'|'sv-branch'|'sv-fern'|'sv-leaf';
const sizes:Record<Art,[number,number]>={
  'sv-vine':[600,900],'sv-eucalyptus':[720,480],'sv-crown':[900,540],'sv-blossom':[1200,400],'sv-branch':[480,733],'sv-fern':[1200,400],'sv-leaf':[128,85],
};
export const artSize=(name:Art)=>sizes[name];

/** A still botanical piece. `mirror` flips it for the opposite side. */
export function Ornament({name,className='',motion,eager=false,mirror=false,style}:{name:Art;className?:string;motion?:Motion;eager?:boolean;mirror?:boolean;style?:CSSProperties}){
  const [width,height]=sizes[name];
  return <span className={`sv-art ${className}`} data-mirror={mirror||undefined} aria-hidden="true" style={style} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></span>;
}
/**
 * Greenery that breathes once revealed: a hanging vine swings ±2° from its top, a sprig ±2° from its
 * stem, 5–8s and alternating. `beat` staggers neighbours so two vines never move in step.
 */
export function Foliage({name,className='',motion,beat=0,origin='50% 0%',eager=false,mirror=false}:{name:Art;className?:string;motion?:Motion;beat?:number;origin?:string;eager?:boolean;mirror?:boolean}){
  const [width,height]=sizes[name];
  /** A mirrored image flips around its transform origin too, so it must stay centred horizontally. */
  if(mirror)origin=`50% ${origin.split(' ')[1]??'0%'}`;
  return <span className={`sv-art sv-sway ${className}`} data-mirror={mirror||undefined} aria-hidden="true" style={{'--sv-beat':`${beat*-1.1}s`,'--sv-sway-time':`${5+(beat%4)}s`,'--sv-origin':origin} as CSSProperties} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></span>;
}
/** Two hanging vines from the top corners, the frame the cover and the finale share with the opening. */
export function Vines({at,eager=false}:{at?:number;eager?:boolean}){
  return <>
    <Foliage name="sv-vine" className="sv-vine sv-vine-left" eager={eager} origin="20% 0%" motion={adorn('drop',at)}/>
    <Foliage name="sv-vine" className="sv-vine sv-vine-right" eager={eager} mirror beat={2} motion={adorn('drop',at===undefined?undefined:at+200)}/>
  </>;
}
/** Leaves that drift down slowly across a dark page, only while that page is near the screen. */
export function FallingLeaves({count=3}:{count?:number}){
  return <div className="sv-leaves" aria-hidden="true">{Array.from({length:count},(_,index)=><i key={index} style={{'--sv-leaf-x':`${18+index*29}%`,'--sv-leaf-delay':`${index*-4.2}s`,'--sv-leaf-time':`${13+index*2}s`} as CSSProperties}><img src={asset('sv-leaf')} width={128} height={85} alt="" loading="lazy" decoding="async"/></i>)}</div>;
}
export function Script({children,as:Tag='h2',className='',motion=reveal('zoom-in')}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`sv-script ${className}`} {...motion}>{children}</Tag>;
}
/** The reference's second voice: tall Instrument Serif headings for every section that is not script. */
export function Heading({children,as:Tag='h2',className='',motion=reveal('zoom-in')}:{children:ReactNode;as?:'h1'|'h2'|'h3';className?:string;motion?:Motion}){
  return <Tag className={`sv-heading ${className}`} {...motion}>{children}</Tag>;
}

/**
 * The round portrait of the couple cards, crowned by an arc of olive leaves. Without a usable photo
 * the circle shows the initial instead of an empty image.
 */
export function Portrait({src,alt,fallback,size='large',motion}:{src?:string;alt:string;fallback:string;size?:'large'|'small';motion?:Motion}){
  return <div className={`sv-portrait-stage sv-portrait-${size}`}>
    <Ornament name="sv-crown" className="sv-portrait-crown" motion={adorn('zoom-in')}/>
    <figure className="sv-portrait" {...motion}><Photo src={src} alt={alt} fallback={fallback}/></figure>
  </div>;
}

/** Line icons for the agenda and attire cards. */
export const Icon=({name}:{name:'rings'|'glasses'|'suit'|'gown'})=><svg className="sv-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{{
  rings:<><circle cx="25" cy="38" r="14"/><circle cx="39" cy="38" r="14"/><path d="M35 16l4-6 4 6-4 4z"/></>,
  glasses:<><path d="M14 10h14l-2 14a5 5 0 01-10 0z"/><path d="M21 29v20M15 50h12"/><path d="M36 14l13-4 3 13a5 5 0 01-9.6 2.6z"/><path d="M47 30l5 18M45 49l11-3"/><path d="M30 6l2-4M33 8l4-2"/></>,
  suit:<><path d="M22 10l10 10 10-10 10 6-4 40H16l-4-40z"/><path d="M32 20v36M26 12l6 14 6-14M28 34h0M28 42h0"/></>,
  gown:<><path d="M26 8c0 6 2 10 6 10s6-4 6-10M26 18l-4 14 10 4 10-4-4-14"/><path d="M22 32L12 58h40L42 32"/></>,
}[name]}</svg>;
