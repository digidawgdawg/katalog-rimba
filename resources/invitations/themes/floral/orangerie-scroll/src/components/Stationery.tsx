import type {CSSProperties,ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

/**
 * Orangerie reveal grammar. `reveal()` marks copy, `adorn()` the painted flowers around it; one card
 * opens as one (see useStoryMotion): copy rises first in 160ms steps, flowers zoom in after it.
 * rise/fall/left/right travel 28px, zoom starts at 60% like a bloom opening, settle starts large,
 * the four corner kinds drift in diagonally. `at` pins an absolute delay for staged scenes.
 */
export type Kind='rise'|'fall'|'left'|'right'|'zoom'|'settle'|'fade'|'from-top-left'|'from-top-right'|'from-bottom-left'|'from-bottom-right';
export type Motion={'data-or-reveal':Kind;'data-or-role'?:'ornament';'data-or-at'?:number};
export const reveal=(kind:Kind='rise',at?:number):Motion=>at===undefined?{'data-or-reveal':kind}:{'data-or-reveal':kind,'data-or-at':at};
export const adorn=(kind:Kind='zoom',at?:number):Motion=>({...reveal(kind,at),'data-or-role':'ornament'});

/**
 * Painted, replaceable slots (WebP) with their intrinsic sizes. Replace any of them with a new render
 * of the same name; keep a transparent background and the stem's root at the bottom edge.
 */
export type Art='or-backdrop'|'or-stem-lily'|'or-stem-dahlia'|'or-stem-alstroemeria'|'or-stem-nerine'|'or-stem-ranunculus'|'or-stem-wild'|'or-stem-crown'
  |'or-bed-left'|'or-bed-center'|'or-bed-right'|'or-cover-cluster'|'or-couple-spray'|'or-trellis'|'or-trellis-foot'|'or-rsvp-garland'
  |'or-gallery-carnation'|'or-gallery-rose'|'or-butterfly-blue'|'or-butterfly-pink'|'or-corner-blossom'|'or-leaf';
const sizes:Record<Art,[number,number]>={
  'or-backdrop':[1080,2340],'or-stem-lily':[174,305],'or-stem-dahlia':[268,294],'or-stem-alstroemeria':[146,294],'or-stem-nerine':[150,305],'or-stem-ranunculus':[188,304],
  'or-stem-wild':[116,302],'or-stem-crown':[400,600],'or-bed-left':[266,280],'or-bed-center':[306,156],'or-bed-right':[266,280],'or-cover-cluster':[298,124],
  'or-couple-spray':[600,900],'or-trellis':[1154,1446],'or-trellis-foot':[273,277],'or-rsvp-garland':[1500,500],'or-gallery-carnation':[460,690],'or-gallery-rose':[620,930],
  'or-butterfly-blue':[160,113],'or-butterfly-pink':[160,113],'or-corner-blossom':[440,440],'or-leaf':[263,271],
};
export const artSize=(name:Art)=>sizes[name];

export function Ornament({name,className='',motion,eager=false,style}:{name:Art;className?:string;motion?:Motion;eager?:boolean;style?:CSSProperties}){
  const [width,height]=sizes[name];
  return <span className={`or-art ${className}`} aria-hidden="true" style={style} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></span>;
}
/**
 * A stem that sways ±3° from its root once revealed, 4–7s and alternating like the orangery's
 * flowers in a draught. `beat` staggers neighbours so a pillar of stems never moves in step.
 */
export function Plant({name,className='',motion,beat=0,origin='50% 100%',eager=false,mirror=false}:{name:Art;className?:string;motion?:Motion;beat?:number;origin?:string;eager?:boolean;mirror?:boolean}){
  const [width,height]=sizes[name];
  return <span className={`or-art or-sway ${className}`} data-mirror={mirror||undefined} aria-hidden="true" style={{'--or-beat':`${beat*-.8}s`,'--or-sway-time':`${4+(beat%4)}s`,...pivot(origin,mirror)} as CSSProperties} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></span>;
}
/**
 * `origin` is where the stem roots on screen. A mirrored image flips (scale -1 1) about that same
 * transform-origin, which would throw it a whole width sideways; so the pivot moves to the matching
 * point of the unflipped image and `--or-flip` translates the flip back into the stem's own box.
 */
function pivot(origin:string,mirror:boolean):Record<string,string>{
  if(!mirror)return {'--or-origin':origin};
  const [x='50%',...rest]=origin.split(' '),screen=x.endsWith('%')?parseFloat(x):50;
  return {'--or-origin':[`${100-screen}%`,...rest].join(' '),'--or-flip':`${2*screen-100}%`};
}
/** A butterfly that drifts in on a zig-zag path once revealed, then keeps beating its wings. */
export function Butterfly({tone='pink',className='',motion,eager=false}:{tone?:'pink'|'blue';className?:string;motion?:Motion;eager?:boolean}){
  return <span className={`or-art or-butterfly or-butterfly-${tone} ${className}`} aria-hidden="true" {...motion}><i><img src={asset(`or-butterfly-${tone}`)} width={160} height={113} alt="" loading={eager?'eager':'lazy'} decoding="async"/></i></span>;
}
export function Script({children,as:Tag='h2',className='',motion=reveal('rise')}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`or-script ${className}`} {...motion}>{children}</Tag>;
}

/**
 * The orangery's two photograph shapes: a tall capsule with an olive rule (cover) and a soft oval
 * (couple, story). Without a usable photo the window shows the initial instead of an empty image.
 */
export function Portrait({shape,src,alt,fallback,priority=false,className='',motion}:{shape:'capsule'|'oval';src?:string;alt:string;fallback:string;priority?:boolean;className?:string;motion?:Motion}){
  return <figure className={`or-portrait or-portrait-${shape} ${className}`} {...motion}><Photo src={src} alt={alt} priority={priority} fallback={fallback}/></figure>;
}

/**
 * Two pillars of cut flowers rising from the screen's lower corners, used by the cover's closing
 * twin (the finale) exactly as the Blade opening scene uses them. Stems arrive from the bottom up.
 */
const pillar:[Art,string][]=[['or-stem-ranunculus','or-pillar-1'],['or-stem-wild','or-pillar-2'],['or-stem-nerine','or-pillar-3'],['or-stem-alstroemeria','or-pillar-4'],['or-stem-dahlia','or-pillar-5'],['or-stem-lily','or-pillar-6'],['or-stem-crown','or-pillar-7']];
export function Pillars({start=0,step=200}:{start?:number;step?:number}){
  return <>{(['left','right'] as const).map(side=><div className={`or-pillar or-pillar-${side}`} aria-hidden="true" key={side}>
    {pillar.map(([name,className],index)=><Plant key={name} name={name} className={className} mirror={side==='right'} beat={index+(side==='right'?2:0)} origin={side==='left'?'0% 100%':'100% 100%'} motion={adorn(index%2?'rise':'zoom',start+index*step)}/>)}
  </div>)}</>;
}
/** The dense bed of tulips, magnolia and dahlias along the bottom edge, in three pieces. */
export function FlowerBed({start=0}:{start?:number}){
  return <div className="or-bed" aria-hidden="true">
    <Plant name="or-bed-left" className="or-bed-left" beat={1} origin="0% 100%" motion={adorn('from-bottom-left',start)}/>
    <Plant name="or-bed-center" className="or-bed-center" beat={2} motion={adorn('rise',start+200)}/>
    <Plant name="or-bed-right" className="or-bed-right" beat={3} origin="100% 100%" motion={adorn('from-bottom-right',start)}/>
  </div>;
}

/** Line icons for the agenda and attire cards. */
export const Icon=({name}:{name:'rings'|'glasses'|'suit'|'gown'})=><svg className="or-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{{
  rings:<><circle cx="25" cy="38" r="14"/><circle cx="39" cy="38" r="14"/><path d="M35 16l4-6 4 6-4 4z"/></>,
  glasses:<><path d="M14 10h14l-2 14a5 5 0 01-10 0z"/><path d="M21 29v20M15 50h12"/><path d="M36 14l13-4 3 13a5 5 0 01-9.6 2.6z"/><path d="M47 30l5 18M45 49l11-3"/><path d="M30 6l2-4M33 8l4-2"/></>,
  suit:<><path d="M22 10l10 10 10-10 10 6-4 40H16l-4-40z"/><path d="M32 20v36M26 12l6 14 6-14M28 34h0M28 42h0"/></>,
  gown:<><path d="M26 8c0 6 2 10 6 10s6-4 6-10M26 18l-4 14 10 4 10-4-4-14"/><path d="M22 32L12 58h40L42 32"/></>,
}[name]}</svg>;
