import type {CSSProperties,ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

/**
 * The reference reveals every layer with AOS (easing "ease"): each element names its entrance, duration
 * and delay, ornaments drifting in from their own side 1–3s after the copy. `aos()` keeps that grammar;
 * the shared section observer flips `data-fg-state` from pending to shown when the element scrolls in.
 */
export type Aos='fade-up'|'fade-down'|'fade-left'|'fade-right'|'fade-down-left'|'fade-down-right'|'fade-up-left'|'fade-up-right'|'zoom-in'|'zoom-out'|'zoom-in-up'|'zoom-in-down'|'zoom-in-left'|'zoom-in-right'|'zoom-out-up'|'slide-left'|'slide-right';
export type Motion={'data-fg-reveal':Aos;style:CSSProperties};
export function aos(kind:Aos,duration=1000,delay=0):Motion{
  return {'data-fg-reveal':kind,style:{'--fg-dur':`${duration}ms`,'--fg-delay':`${delay}ms`} as CSSProperties};
}

export type Art='fg-mountains'|'fg-lake-bridge'|'fg-gate'|'fg-gazebo'|'fg-birdbath'|'fg-grass'|'fg-hedge'|'fg-lakeshore'|'fg-tree-oak'|'fg-tree-cypress'|'fg-tree-faded'|'fg-tree-blossom'|'fg-tree-saplings'
  |'fg-bouquet-left'|'fg-bouquet-right'|'fg-peony-cluster'|'fg-tulips'|'fg-hollyhock'|'fg-stem-lavender'|'fg-stem-cosmos'|'fg-stem-delphinium'|'fg-stem-iris'|'fg-stem-foxglove'
  |'fg-garland-blossom'|'fg-garland-peony'|'fg-garland-wild'|'fg-peony'|'fg-leaf-sprig'|'fg-swan-1'|'fg-swan-2'|'fg-hummingbird'|'fg-butterfly-pink'|'fg-butterfly-lilac'|'fg-flock'
  |'fg-bird-1'|'fg-bird-2'|'fg-bird-3'|'fg-bird-4'|'fg-frame-oval-mauve'|'fg-frame-oval-ivory'|'fg-frame-event'|'fg-frame-filigree'|'fg-frame-quote'|'fg-divider-ribbon';
const sizes:Record<Art,[number,number]>={
  'fg-mountains':[1400,370],'fg-lake-bridge':[1400,692],'fg-gate':[900,989],'fg-gazebo':[760,793],'fg-birdbath':[423,573],'fg-grass':[1400,203],'fg-hedge':[1400,252],'fg-lakeshore':[1400,212],
  'fg-tree-oak':[600,567],'fg-tree-cypress':[223,631],'fg-tree-faded':[470,526],'fg-tree-blossom':[588,607],'fg-tree-saplings':[322,623],
  'fg-bouquet-left':[266,280],'fg-bouquet-right':[266,280],'fg-peony-cluster':[273,277],'fg-tulips':[306,156],'fg-hollyhock':[268,294],
  'fg-stem-lavender':[116,302],'fg-stem-cosmos':[146,294],'fg-stem-delphinium':[150,305],'fg-stem-iris':[188,304],'fg-stem-foxglove':[174,305],
  'fg-garland-blossom':[295,103],'fg-garland-peony':[298,124],'fg-garland-wild':[289,118],'fg-peony':[299,266],'fg-leaf-sprig':[263,271],
  'fg-swan-1':[260,192],'fg-swan-2':[260,180],'fg-hummingbird':[220,183],'fg-butterfly-pink':[160,113],'fg-butterfly-lilac':[160,113],'fg-flock':[360,196],
  'fg-bird-1':[140,140],'fg-bird-2':[140,140],'fg-bird-3':[140,140],'fg-bird-4':[140,140],
  'fg-frame-oval-mauve':[640,871],'fg-frame-oval-ivory':[620,856],'fg-frame-event':[820,1237],'fg-frame-filigree':[734,586],'fg-frame-quote':[743,703],'fg-divider-ribbon':[560,220],
};

/** Decorative artwork; never announced to assistive technology. Placement lives on the span so sway can own the image. */
export function Ornament({name,className='',eager=false,motion,style}:{name:Art;className?:string;eager?:boolean;motion?:Motion;style?:CSSProperties}){
  const [width,height]=sizes[name];
  return <span className={`fg-art fg-art-${name} ${className}`} aria-hidden="true" {...motion} style={{...motion?.style,...style}}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async" draggable={false}/></span>;
}

/**
 * A plant that keeps the reference's `goyang` sway (±3°) once it has arrived. `sway` is the period in
 * seconds (the reference uses 2–7s) and `origin` the pivot, normally the base of the stem.
 */
export function Plant({name,className='',motion,sway=5,origin='50% 100%',eager=false}:{name:Art;className?:string;motion?:Motion;sway?:number;origin?:string;eager?:boolean}){
  return <Ornament name={name} className={`fg-sway ${className}`} eager={eager} motion={motion} style={{'--fg-sway':`${sway}s`,'--fg-origin':origin} as CSSProperties}/>;
}

/** Imperial Script heading in plum, the reference's single-line titles. */
export function Script({children,as:Tag='h2',className='',motion=aos('zoom-in',1000)}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`fg-script ${className}`} {...motion}>{children}</Tag>;
}
/** Pink ribbon bow with blush blooms, used above titles the way the reference ties its headings. */
export function Ribbon({className='',motion=aos('zoom-in',1500,200)}:{className?:string;motion?:Motion}){
  return <Ornament name="fg-divider-ribbon" className={`fg-ribbon ${className}`} motion={motion}/>;
}

/**
 * A swallow in flight: four wing poses cycle 1-2-3-4-3-2 (the reference's flap), while the bird
 * crosses its patch of sky on a long diagonal path.
 */
export function Bird({className='',delay=0,duration=14}:{className?:string;delay?:number;duration?:number}){
  return <span className={`fg-bird ${className}`} aria-hidden="true" style={{'--fg-fly-delay':`${delay}s`,'--fg-fly':`${duration}s`} as CSSProperties}>
    <span className="fg-bird-body">{([1,2,3,4] as const).map(frame=><img key={frame} className={`fg-wing fg-wing-${frame}`} src={asset(`fg-bird-${frame}`)} width={140} height={140} alt="" loading="lazy" decoding="async" draggable={false}/>)}</span>
  </span>;
}
/** Butterfly that beats its wings while it wanders, the reference's `flap` + `fly` pair. */
export function Butterfly({tone='pink',className='',motion}:{tone?:'pink'|'lilac';className?:string;motion?:Motion}){
  return <span className={`fg-butterfly fg-butterfly-${tone} ${className}`} aria-hidden="true" {...motion}><span className="fg-butterfly-path"><img src={asset(`fg-butterfly-${tone}`)} width={160} height={113} alt="" loading="lazy" decoding="async" draggable={false}/></span></span>;
}
/** A swan gliding in across the lake from its side (the reference's slideLeft / slideRight, 6s ease-out). */
export function Swan({pose=1,from='right',className='',eager=false,delay=0}:{pose?:1|2;from?:'left'|'right';className?:string;eager?:boolean;delay?:number}){
  return <span className={`fg-swan ${className}`} aria-hidden="true" {...aos(from==='right'?'slide-left':'slide-right',6000,delay)}><img src={asset(`fg-swan-${pose}`)} width={260} height={pose===1?192:180} alt="" loading={eager?'eager':'lazy'} decoding="async" draggable={false}/></span>;
}
/** A hummingbird hovering beside a bloom. */
export function Hummingbird({className='',motion}:{className?:string;motion?:Motion}){
  return <Ornament name="fg-hummingbird" className={`fg-hummingbird ${className}`} motion={motion}/>;
}

/** Portrait in a carved oval: mauve for the couple on the cover, ivory for each of the couple. */
export function OvalPhoto({src,alt,fallback,tone='ivory',priority=false,className='',motion=aos('zoom-out',1000)}:{src?:string;alt:string;fallback:string;tone?:'mauve'|'ivory';priority?:boolean;className?:string;motion?:Motion}){
  return <figure className={`fg-oval fg-oval-${tone} ${className}`} {...motion}><span className="fg-oval-window"><Photo src={src} alt={alt} priority={priority} fallback={fallback}/></span><Ornament name={tone==='mauve'?'fg-frame-oval-mauve':'fg-frame-oval-ivory'} className="fg-oval-frame" eager={priority}/></figure>;
}
/** Gold filigree photo frame with wisteria and a rose at its crown, for the love-story chapters. */
export function FiligreePhoto({src,alt,fallback,className=''}:{src?:string;alt:string;fallback:string;className?:string}){
  return <figure className={`fg-filigree ${className}`}><span className="fg-filigree-window"><Photo src={src} alt={alt} fallback={fallback}/></span><Ornament name="fg-frame-filigree" className="fg-filigree-frame"/></figure>;
}

/**
 * The reference's flower bed under a section: stems grow in pairs from the outside in, each a little
 * sooner than the last (zoom-in 1500/1100 down to 1000/800), with a garland in the middle.
 */
export function FlowerBed({className='',garland='fg-garland-wild'}:{className?:string;garland?:'fg-garland-wild'|'fg-garland-peony'|'fg-garland-blossom'}){
  return <div className={`fg-bed ${className}`} aria-hidden="true">
    <Plant name="fg-stem-foxglove" className="fg-bed-1 fg-bed-left" sway={5} motion={aos('zoom-in',1500,1100)}/>
    <Plant name="fg-stem-delphinium" className="fg-bed-2 fg-bed-left" sway={4} motion={aos('zoom-in',1400,1000)}/>
    <Plant name="fg-stem-lavender" className="fg-bed-3 fg-bed-left" sway={3} motion={aos('zoom-in',1200,900)}/>
    <Plant name="fg-tulips" className="fg-bed-4 fg-bed-left" sway={6} motion={aos('zoom-in',1000,800)}/>
    <Plant name="fg-stem-iris" className="fg-bed-1 fg-bed-right" sway={5} motion={aos('zoom-in',1500,1100)}/>
    <Plant name="fg-stem-cosmos" className="fg-bed-2 fg-bed-right" sway={4} motion={aos('zoom-in',1400,1000)}/>
    <Plant name="fg-stem-lavender" className="fg-bed-3 fg-bed-right" sway={3} motion={aos('zoom-in',1200,900)}/>
    <Plant name="fg-hollyhock" className="fg-bed-4 fg-bed-right" sway={6} motion={aos('zoom-in',1000,800)}/>
    <Ornament name={garland} className="fg-bed-garland" motion={aos('zoom-in',1000,800)}/>
  </div>;
}

/**
 * The garden scene from the reference's first and last pages, layered back to front: sky, misty
 * mountains, faded trees, the lake with its stone bridge and swans, trees at each side and a bank of
 * flowers in front. `variant` swaps the centrepiece: the wisteria gate or the bird bath.
 */
export function GardenScene({variant='gate',className='',delay=0,children}:{variant?:'gate'|'birdbath'|'lake';className?:string;delay?:number;children?:ReactNode}){
  const d=(ms:number)=>ms+delay;
  return <div className={`fg-scene fg-scene-is-${variant} ${className}`} aria-hidden="true">
    <span className="fg-scene-sky"/>
    <Ornament name="fg-mountains" className="fg-scene-mountains" motion={aos('fade-up',2600,d(300))}/>
    <Ornament name="fg-tree-faded" className="fg-scene-faded fg-scene-faded-left" motion={aos('fade-up',2500,d(500))}/>
    <Ornament name="fg-tree-faded" className="fg-scene-faded fg-scene-faded-right" motion={aos('fade-up',2500,d(700))}/>
    <Ornament name="fg-lake-bridge" className="fg-scene-lake" motion={aos('fade-up',2500,d(900))}/>
    <Swan pose={1} from="right" className="fg-scene-swan fg-scene-swan-1" delay={d(2700)}/>
    <Swan pose={2} from="left" className="fg-scene-swan fg-scene-swan-2" delay={d(2700)}/>
    {variant==='gate'&&<Ornament name="fg-gate" className="fg-scene-gate" motion={aos('zoom-out',2300,d(600))}/>}
    {variant==='birdbath'&&<Ornament name="fg-birdbath" className="fg-scene-birdbath" motion={aos('fade-up',2000,d(500))}/>}
    <Plant name="fg-tree-oak" className="fg-scene-tree fg-scene-tree-left" sway={6} motion={aos('fade-right',2600,d(1200))}/>
    <Plant name="fg-tree-blossom" className="fg-scene-tree fg-scene-tree-right" sway={7} motion={aos('fade-left',2600,d(1400))}/>
    <Plant name="fg-tree-cypress" className="fg-scene-cypress fg-scene-cypress-left" sway={6} motion={aos('fade-right',2400,d(1000))}/>
    <Plant name="fg-tree-saplings" className="fg-scene-cypress fg-scene-cypress-right" sway={5} motion={aos('fade-left',2400,d(1100))}/>
    <Ornament name="fg-hedge" className="fg-scene-hedge" motion={aos('fade-up',2000,d(1500))}/>
    <div className="fg-scene-bed">
      <Plant name="fg-hollyhock" className="fg-bed-hollyhock-left" sway={5} motion={aos('fade-up',2300,d(1300))}/>
      <Plant name="fg-stem-foxglove" className="fg-bed-foxglove" sway={4} motion={aos('zoom-in-up',2600,d(1600))}/>
      <Plant name="fg-peony-cluster" className="fg-bed-peony-left" sway={6} motion={aos('fade-right',2200,d(1300))}/>
      <Plant name="fg-tulips" className="fg-bed-tulips" sway={7} motion={aos('fade-up',1500,d(600))}/>
      <Plant name="fg-stem-delphinium" className="fg-bed-delphinium" sway={4} motion={aos('zoom-in-up',2000,d(1000))}/>
      <Plant name="fg-stem-lavender" className="fg-bed-lavender" sway={3} motion={aos('zoom-in-right',2100,d(700))}/>
      <Plant name="fg-peony" className="fg-bed-peony-right" sway={6} motion={aos('fade-left',2400,d(1300))}/>
      <Plant name="fg-hollyhock" className="fg-bed-hollyhock-right" sway={5} motion={aos('fade-up',2300,d(1500))}/>
      <Ornament name="fg-garland-peony" className="fg-bed-garland" motion={aos('fade-up',1500,d(500))}/>
    </div>
    {children}
  </div>;
}
