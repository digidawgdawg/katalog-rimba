import type {CSSProperties,ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

/**
 * Storybook reveal grammar. `reveal()` marks copy and `adorn()` the painted ornaments around it; the
 * card they share opens as one (see useStoryMotion): copy first in 160ms steps, ornaments after.
 * A kind is the start pose: rise/fall/left/right travel 28px, bloom and settle scale in, garland
 * starts large and settles like a wreath being hung. `at` pins an absolute delay for staged scenes.
 */
export type Kind='rise'|'fall'|'left'|'right'|'bloom'|'settle'|'garland'|'fade';
export type Motion={'data-cf-reveal':Kind;'data-cf-role'?:'ornament';'data-cf-at'?:number};
export const reveal=(kind:Kind='rise',at?:number):Motion=>at===undefined?{'data-cf-reveal':kind}:{'data-cf-reveal':kind,'data-cf-at':at};
export const adorn=(kind:Kind='bloom',at?:number):Motion=>({...reveal(kind,at),'data-cf-role':'ornament'});

/** Painted, replaceable slots (WebP) with their intrinsic sizes. */
export type Art='cf-stem-delphinium'|'cf-stem-foxglove'|'cf-stem-cosmos'|'cf-stem-lavender'|'cf-stem-iris'|'cf-hollyhock'|'cf-peony'|'cf-peony-cluster'|'cf-tulips'
  |'cf-bouquet-left'|'cf-bouquet-right'|'cf-garland-peony'|'cf-garland-blossom'|'cf-garland-wild'|'cf-butterfly-pink'|'cf-butterfly-lilac'|'cf-swan-1'|'cf-swan-2'|'cf-gazebo'
  |'cf-leaf-sprig'|'cf-ribbon-bow'|'cf-cover-garden'|'cf-hanging-blossom'|'cf-willow'|'cf-climbing-rose'|'cf-peony-rose'|'cf-hydrangea'|'cf-bluebell'
  |'cf-rose-garland'|'cf-rose-corner'|'cf-rose';
const sizes:Record<Art,[number,number]>={
  'cf-stem-delphinium':[150,305],'cf-stem-foxglove':[174,305],'cf-stem-cosmos':[146,294],'cf-stem-lavender':[116,302],'cf-stem-iris':[188,304],'cf-hollyhock':[268,294],
  'cf-peony':[299,266],'cf-peony-cluster':[273,277],'cf-tulips':[306,156],'cf-bouquet-left':[266,280],'cf-bouquet-right':[266,280],'cf-garland-peony':[298,124],
  'cf-garland-blossom':[295,103],'cf-garland-wild':[289,118],'cf-butterfly-pink':[160,113],'cf-butterfly-lilac':[160,113],'cf-swan-1':[260,192],'cf-swan-2':[260,180],
  'cf-gazebo':[760,793],'cf-leaf-sprig':[263,271],'cf-ribbon-bow':[560,220],'cf-cover-garden':[1000,1500],'cf-hanging-blossom':[600,900],
  'cf-willow':[600,900],'cf-climbing-rose':[600,900],'cf-peony-rose':[760,507],'cf-hydrangea':[600,900],'cf-bluebell':[600,900],'cf-rose-garland':[1500,500],
  'cf-rose-corner':[760,760],'cf-rose':[440,440],
};
/** Drawn ornaments (SVG) with their viewBox sizes. */
export type Drawing='cf-corner'|'cf-crest'|'cf-cut-frame'|'cf-mirror'|'cf-scallop-frame'|'cf-divider'|'cf-castle'|'cf-curtain'|'cf-valance'|'cf-scroll-corner'|'cf-satin'|'cf-rococo-corner';
const drawn:Record<Drawing,[number,number]>={
  'cf-corner':[160,160],'cf-crest':[160,214],'cf-cut-frame':[360,420],'cf-mirror':[280,420],'cf-scallop-frame':[300,360],'cf-divider':[240,32],'cf-castle':[300,260],
  'cf-curtain':[200,600],'cf-valance':[400,72],'cf-scroll-corner':[80,80],'cf-satin':[120,360],'cf-rococo-corner':[200,200],
};

export function Ornament({name,className='',motion,eager=false,style}:{name:Art;className?:string;motion?:Motion;eager?:boolean;style?:CSSProperties}){
  const [width,height]=sizes[name];
  return <span className={`cf-art ${className}`} aria-hidden="true" style={style} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></span>;
}
export function Drawn({name,className='',motion,style}:{name:Drawing;className?:string;motion?:Motion;style?:CSSProperties}){
  const [width,height]=drawn[name];
  return <span className={`cf-art ${className}`} aria-hidden="true" style={style} {...motion}><img src={asset(name,'svg')} width={width} height={height} alt="" decoding="async"/></span>;
}
/**
 * A stem that sways from its root once revealed: `lean` picks the reference's floralSwayLeft/Right
 * (−2.8°…2.2°, 4.5–5.8s) or the softer breathing sway; `beat` staggers neighbours.
 */
export function Plant({name,className='',motion,lean='left',beat=0,origin='50% 100%',eager=false}:{name:Art;className?:string;motion?:Motion;lean?:'left'|'right'|'soft';beat?:number;origin?:string;eager?:boolean}){
  const [width,height]=sizes[name];
  return <span className={`cf-art cf-sway cf-sway-${lean} ${className}`} aria-hidden="true" style={{'--cf-beat':`${beat*-.7}s`,'--cf-origin':origin} as CSSProperties} {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></span>;
}
export function Butterfly({tone='pink',className='',motion,eager=false}:{tone?:'pink'|'lilac';className?:string;motion?:Motion;eager?:boolean}){
  return <span className={`cf-art cf-butterfly cf-butterfly-${tone} ${className}`} aria-hidden="true" {...motion}><i><img src={asset(`cf-butterfly-${tone}`)} width={160} height={113} alt="" loading={eager?'eager':'lazy'} decoding="async"/></i></span>;
}
export function Swan({pose=1,className='',motion}:{pose?:1|2;className?:string;motion?:Motion}){
  return <span className={`cf-art cf-swan ${className}`} aria-hidden="true" {...motion}><img src={asset(`cf-swan-${pose}`)} width={260} height={pose===1?192:180} alt="" loading="lazy" decoding="async"/></span>;
}
export function Script({children,as:Tag='h2',className='',motion=reveal('rise')}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`cf-script ${className}`} {...motion}>{children}</Tag>;
}
export const Divider=({motion=reveal('fade')}:{motion?:Motion})=><Drawn name="cf-divider" className="cf-divider" motion={motion}/>;

/** Crown over an oval cartouche holding the couple's initials. */
export function Crest({first,second,className='',motion}:{first:string;second:string;className?:string;motion?:Motion}){
  return <span className={`cf-crest ${className}`} aria-hidden="true" {...motion}><img src={asset('cf-crest','svg')} width={160} height={214} alt="" decoding="async"/><b>{first.slice(0,1)}<i>&amp;</i>{second.slice(0,1)}</b></span>;
}

/**
 * Three photograph frames, each a window the customer's photo fills: the paper-cut sage frame of the
 * opening and closing, the gilt rococo mirror of the cover and the scalloped blush oval of the couple.
 * Without a usable photo the window shows the initial instead of an empty image.
 */
type Framed={src?:string;alt:string;fallback:string;priority?:boolean;className?:string;motion?:Motion};
function Framed({kind,frame,src,alt,fallback,priority=false,className='',motion}:Framed&{kind:'cut'|'mirror'|'scallop';frame:Drawing}){
  const [width,height]=drawn[frame];
  return <figure className={`cf-frame cf-frame-${kind} ${className}`} {...motion}>
    <span className="cf-window"><Photo src={src} alt={alt} priority={priority} fallback={fallback}/></span>
    <img className="cf-frame-art" src={asset(frame,'svg')} width={width} height={height} alt="" aria-hidden="true" decoding="async"/>
  </figure>;
}
export const CutPhoto=(props:Framed)=><Framed kind="cut" frame="cf-cut-frame" {...props}/>;
export const MirrorPhoto=(props:Framed)=><Framed kind="mirror" frame="cf-mirror" {...props}/>;
export const ScallopPhoto=(props:Framed)=><Framed kind="scallop" frame="cf-scallop-frame" {...props}/>;

/** Gold scroll corners on a card, drawn once and mirrored into the other three corners by CSS. */
export const ScrollCorners=()=><span className="cf-corners" aria-hidden="true">{[0,1,2,3].map(index=><img key={index} src={asset('cf-scroll-corner','svg')} width={80} height={80} alt="" decoding="async"/>)}</span>;

/** Line icons for the agenda and attire panels. */
export const Icon=({name}:{name:'rings'|'carriage'|'suit'|'gown'})=><svg className="cf-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{{
  rings:<><circle cx="25" cy="38" r="14"/><circle cx="39" cy="38" r="14"/><path d="M35 16l4-6 4 6-4 4z"/></>,
  carriage:<><path d="M10 40h40l4-10H22l-4-10h-8z"/><circle cx="20" cy="46" r="6"/><circle cx="44" cy="46" r="6"/><path d="M26 30v10M38 30v10M50 22l6-4"/></>,
  suit:<><path d="M22 10l10 10 10-10 10 6-4 40H16l-4-40z"/><path d="M32 20v36M26 12l6 14 6-14M28 34h0M28 42h0"/></>,
  gown:<><path d="M26 8c0 6 2 10 6 10s6-4 6-10M26 18l-4 14 10 4 10-4-4-14"/><path d="M22 32L12 58h40L42 32"/></>,
}[name]}</svg>;
