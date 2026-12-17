import type {CSSProperties,ReactNode,SyntheticEvent} from 'react';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

/**
 * Paon Bordeaux reveal grammar. `reveal()` marks copy, `adorn()` the painted flowers around it; one card
 * opens as one (see useStoryMotion): copy arrives first in 160ms steps, flowers zoom in after it.
 * rise/fall travel 28px, zoom starts at 60% like a bloom opening, settle starts large.
 * `at` pins an absolute delay for the cover's staged entrance.
 */
export type Kind='rise'|'fall'|'left'|'right'|'zoom'|'zoom-up'|'settle'|'fade';
export type Motion={'data-pb-reveal':Kind;'data-pb-role'?:'ornament';'data-pb-at'?:number};
export const reveal=(kind:Kind='rise',at?:number):Motion=>at===undefined?{'data-pb-reveal':kind}:{'data-pb-reveal':kind,'data-pb-at':at};
export const adorn=(kind:Kind='zoom',at?:number):Motion=>({...reveal(kind,at),'data-pb-role':'ornament'});

/**
 * Painted, replaceable slots (WebP, transparent unless noted) with their intrinsic sizes.
 * Drop a render with the same name into public/images; until then the slot hides itself and the
 * layout carries on with colour and line alone. Stems keep their root on the bottom edge.
 */
export type Art='pb-forest'|'pb-frame'|'pb-cover-branch'|'pb-cover-lineart'|'pb-cover-wild'|'pb-cover-honeysuckle'
  |'pb-bloom-protea'|'pb-bloom-dahlia'|'pb-bloom-ivory'|'pb-bloom-sunflower'|'pb-stem-tulip'|'pb-stem-rust'|'pb-leaf-olive'|'pb-sprig'
  |'pb-meadow-1'|'pb-meadow-2'|'pb-meadow-3'|'pb-meadow-4'|'pb-meadow-5'|'pb-peacock';
const sizes:Record<Art,[number,number]>={
  'pb-forest':[1080,1620],'pb-frame':[900,1200],'pb-cover-branch':[700,900],'pb-cover-lineart':[1080,900],'pb-cover-wild':[520,700],'pb-cover-honeysuckle':[520,700],
  'pb-bloom-protea':[520,560],'pb-bloom-dahlia':[560,520],'pb-bloom-ivory':[560,480],'pb-bloom-sunflower':[520,520],'pb-stem-tulip':[300,620],'pb-stem-rust':[360,620],'pb-leaf-olive':[520,700],'pb-sprig':[420,620],
  'pb-meadow-1':[320,560],'pb-meadow-2':[320,560],'pb-meadow-3':[320,560],'pb-meadow-4':[320,560],'pb-meadow-5':[320,560],'pb-peacock':[600,900],
};
export const ART_SLOTS=Object.keys(sizes) as Art[];
export const artSize=(name:Art)=>sizes[name];

/** A missing render removes its own slot instead of leaving a broken frame behind. */
const hideMissing=(event:SyntheticEvent<HTMLImageElement>)=>{event.currentTarget.parentElement?.setAttribute('data-missing','');};

export function Ornament({name,className='',motion,eager=false,mirror=false,style}:{name:Art;className?:string;motion?:Motion;eager?:boolean;mirror?:boolean;style?:CSSProperties}){
  const [width,height]=sizes[name];
  return <span className={`pb-art ${className}`} data-mirror={mirror||undefined} aria-hidden="true" style={style} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async" draggable={false} onError={hideMissing}/></span>;
}
/**
 * A stem that sways ±4° from its root once revealed, 5s alternating like the reference's `leftRight`.
 * `beat` staggers neighbours so a row of stems never moves in step.
 */
export function Plant({name,className='',motion,beat=0,origin='50% 100%',eager=false,mirror=false}:{name:Art;className?:string;motion?:Motion;beat?:number;origin?:string;eager?:boolean;mirror?:boolean}){
  const [width,height]=sizes[name];
  return <span className={`pb-art pb-sway ${className}`} data-mirror={mirror||undefined} aria-hidden="true" style={{'--pb-beat':`${-1-beat*.7}s`,'--pb-sway-time':`${5+(beat%3)*.6}s`,'--pb-origin':origin} as CSSProperties} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async" draggable={false} onError={hideMissing}/></span>;
}
export function Heading({children,as:Tag='h2',className='',motion=reveal('zoom')}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`pb-heading ${className}`} {...motion}>{children}</Tag>;
}

/**
 * The two photograph shapes: a round-topped arch ringed by a fine offset line (couple, story) and
 * the capsule that sits inside the painted frame (cover). Without a usable photo the initial shows.
 */
export function Portrait({shape,src,alt,fallback,priority=false,className='',motion}:{shape:'arch'|'capsule';src?:string;alt:string;fallback:string;priority?:boolean;className?:string;motion?:Motion}){
  return <figure className={`pb-portrait pb-portrait-${shape} ${className}`} {...motion}><Photo src={src} alt={alt} priority={priority} fallback={fallback}/></figure>;
}

/**
 * The painted frame around the cover capsule, then its wreath: protea and olive leaves over the top,
 * a tulip and a sprig on the sides, dahlias and ivory blooms at the foot. Blooms follow the frame
 * 50ms apart, the way the reference lets the flowers settle after the photograph.
 */
export function FrameWreath({start}:{start:number}){
  const at=(index:number)=>start+index*50;
  return <div className="pb-wreath" aria-hidden="true">
    <Plant name="pb-leaf-olive" className="pb-wreath-leaf" eager origin="100% 100%" motion={adorn('zoom',at(0))}/>
    <Ornament name="pb-bloom-protea" className="pb-wreath-protea" eager motion={adorn('zoom',at(1))}/>
    <Plant name="pb-sprig" className="pb-wreath-sprig" eager beat={1} origin="50% 100%" motion={adorn('zoom',at(2))}/>
    <Plant name="pb-stem-tulip" className="pb-wreath-tulip" eager mirror beat={2} origin="50% 100%" motion={adorn('zoom',at(3))}/>
    <Ornament name="pb-bloom-protea" className="pb-wreath-protea-low" eager mirror motion={adorn('zoom',at(4))}/>
    <Ornament name="pb-bloom-dahlia" className="pb-wreath-dahlia" eager motion={adorn('zoom',at(5))}/>
    <Ornament name="pb-bloom-ivory" className="pb-wreath-ivory" eager motion={adorn('zoom',at(6))}/>
  </div>;
}

/**
 * The cluster that straddles the seam where a maroon block begins: dahlia, sunflower, protea and
 * ivory blooms hang over the line from above, with an optional peacock perched on the right.
 */
export function SeamCluster({peacock=false}:{peacock?:boolean}){
  return <div className="pb-seam" aria-hidden="true">
    <Ornament name="pb-bloom-dahlia" className="pb-seam-dahlia" motion={adorn('fall')}/>
    <Ornament name="pb-bloom-sunflower" className="pb-seam-sunflower" motion={adorn('fall')}/>
    <Ornament name="pb-bloom-protea" className="pb-seam-protea" motion={adorn('fall')}/>
    <Plant name="pb-stem-rust" className="pb-seam-rust" beat={1} origin="50% 0%" motion={adorn('fall')}/>
    <Plant name="pb-leaf-olive" className="pb-seam-leaf" mirror beat={2} origin="0% 0%" motion={adorn('fall')}/>
    {peacock?<Ornament name="pb-peacock" className="pb-seam-peacock" motion={adorn('fall')}/>:<Ornament name="pb-bloom-ivory" className="pb-seam-ivory" motion={adorn('fall')}/>}
  </div>;
}

/** Nine wildflower stems along a block's bottom edge, built from five renders and their mirrors. */
const meadow:[Art,boolean][]=[['pb-meadow-1',false],['pb-meadow-2',false],['pb-meadow-3',true],['pb-meadow-4',false],['pb-meadow-5',false],['pb-meadow-4',true],['pb-meadow-3',false],['pb-meadow-2',true],['pb-meadow-1',true]];
export function Meadow({peacocks=false}:{peacocks?:boolean}){
  return <div className="pb-meadow" aria-hidden="true">
    {meadow.map(([name,mirror],index)=><Plant key={index} name={name} className={`pb-meadow-stem pb-meadow-${index+1}`} mirror={mirror} beat={index} motion={adorn('rise')}/>)}
    {peacocks&&<><Ornament name="pb-peacock" className="pb-meadow-peacock pb-meadow-peacock-left" motion={adorn('rise')}/><Ornament name="pb-peacock" className="pb-meadow-peacock pb-meadow-peacock-right" mirror motion={adorn('rise')}/></>}
  </div>;
}

/** The arrangement gathered beneath the maroon event capsule. */
export function CapsuleBouquet(){
  return <div className="pb-bouquet" aria-hidden="true">
    <Plant name="pb-leaf-olive" className="pb-bouquet-leaf" origin="100% 0%" motion={adorn('fall')}/>
    <Ornament name="pb-bloom-dahlia" className="pb-bouquet-dahlia" motion={adorn('fall')}/>
    <Ornament name="pb-bloom-sunflower" className="pb-bouquet-sunflower" motion={adorn('fall')}/>
    <Ornament name="pb-bloom-protea" className="pb-bouquet-protea" motion={adorn('fall')}/>
    <Plant name="pb-stem-rust" className="pb-bouquet-rust" mirror beat={1} origin="0% 0%" motion={adorn('fall')}/>
    <Ornament name="pb-bloom-ivory" className="pb-bouquet-ivory" motion={adorn('fall')}/>
  </div>;
}

/** Line icons for the event capsule and the attire cards. */
export const Icon=({name}:{name:'rings'|'glasses'|'suit'|'gown'})=><svg className="pb-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{{
  rings:<><circle cx="25" cy="38" r="14"/><circle cx="39" cy="38" r="14"/><path d="M35 16l4-6 4 6-4 4z"/></>,
  glasses:<><path d="M14 10h14l-2 14a5 5 0 01-10 0z"/><path d="M21 29v20M15 50h12"/><path d="M36 14l13-4 3 13a5 5 0 01-9.6 2.6z"/><path d="M47 30l5 18M45 49l11-3"/><path d="M30 6l2-4M33 8l4-2"/></>,
  suit:<><path d="M22 10l10 10 10-10 10 6-4 40H16l-4-40z"/><path d="M32 20v36M26 12l6 14 6-14M28 34h0M28 42h0"/></>,
  gown:<><path d="M26 8c0 6 2 10 6 10s6-4 6-10M26 18l-4 14 10 4 10-4-4-14"/><path d="M22 32L12 58h40L42 32"/></>,
}[name]}</svg>;
