import type {CSSProperties,ReactNode} from 'react';
import type {InvitationConfig} from '../lib/config-types';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

/**
 * The reference reveals everything with AOS: each element names its own entrance, duration and delay
 * (zoom-out frames, zoom-in titles, fade-up copy, ornaments drifting in from their side 1–3s later).
 * `aos()` keeps that grammar; the shared section observer flips `data-tr-state` when it scrolls in.
 */
export type Aos='fade-up'|'fade-down'|'fade-left'|'fade-right'|'fade-down-left'|'fade-down-right'|'fade-up-left'|'fade-up-right'|'zoom-in'|'zoom-out'|'zoom-in-up'|'zoom-in-down'|'zoom-in-left'|'zoom-in-right'|'zoom-out-up';
export type Motion={'data-tr-reveal':Aos;style:CSSProperties};
export function aos(kind:Aos,duration=1000,delay=0):Motion{
  return {'data-tr-reveal':kind,style:{'--tr-dur':`${duration}ms`,'--tr-delay':`${delay}ms`} as CSSProperties};
}

type Art='floral-left'|'floral-right'|'orn-corner'|'orn-divider'|'hero-arch'|'portrait-frame'|'gift-envelope'|'tr-velvet-drape'|'tr-chandelier'|'tr-candelabra'|'tr-satin'|'tr-parchment'|'tr-wax-seal'|'tr-frame-landscape'|'tr-frame-portrait'|'tr-classical-pillar'|'tr-roses-maroon'
  |'tr-red-carpet-stairs'|'tr-ring-marker';
const sizes:Record<Art,[number,number]>={
  'floral-left':[704,570],'floral-right':[724,569],'orn-corner':[470,530],'orn-divider':[830,140],'hero-arch':[848,1201],'portrait-frame':[888,1140],'gift-envelope':[840,519],'tr-velvet-drape':[312,900],'tr-chandelier':[614,720],'tr-candelabra':[425,640],'tr-satin':[1600,151],'tr-parchment':[601,900],'tr-wax-seal':[297,300],'tr-frame-landscape':[1100,819],'tr-frame-portrait':[802,1000],'tr-classical-pillar':[207,900],'tr-roses-maroon':[750,760],
  'tr-red-carpet-stairs':[1024,867],
  'tr-ring-marker':[288,235],
};

/** Decorative artwork; never announced to assistive technology. Placement lives on the span so sway can own the image. */
export function Ornament({name,className='',eager=false,motion}:{name:Art;className?:string;eager?:boolean;motion?:Motion}){
  const [width,height]=sizes[name];
  return <span className={`tr-art tr-art-${name} ${className}`} aria-hidden="true" {...motion}><img src={asset(name)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async" draggable={false}/></span>;
}

/** Calligraphic gold title, the reference's single-line script headings. */
export function Script({children,as:Tag='h2',className='',motion=aos('zoom-in',1000)}:{children:ReactNode;as?:'h1'|'h2'|'h3'|'p';className?:string;motion?:Motion}){
  return <Tag className={`tr-script ${className}`} {...motion}>{children}</Tag>;
}
export function Divider({className='',motion=aos('zoom-in',1500,200)}:{className?:string;motion?:Motion}){return <Ornament name="orn-divider" className={`tr-divider ${className}`} motion={motion}/>;}

/** Burgundy velvet drapes hanging from the top corners, tied back with gold cord. The right one is the left mirrored,
 *  so its entrance is named for the left side and arrives from the right. */
export function Drapes({className='',delay=600,eager=false}:{className?:string;delay?:number;eager?:boolean}){
  return <div className={`tr-drapes ${className}`} aria-hidden="true">
    <Ornament name="tr-velvet-drape" className="tr-drape tr-drape-left" eager={eager} motion={aos('fade-down-right',2400,delay)}/>
    <Ornament name="tr-velvet-drape" className="tr-drape tr-drape-right" eager={eager} motion={aos('fade-down-right',2400,delay)}/>
  </div>;
}
/** A lit chandelier on its chain; it swings from the ceiling like the reference's `goyang`. */
export function Chandelier({className='',delay=1400,eager=false}:{className?:string;delay?:number;eager?:boolean}){
  return <Ornament name="tr-chandelier" className={`tr-chandelier tr-sway-top ${className}`} eager={eager} motion={aos('zoom-in-down',2400,delay)}/>;
}
/** Lit three-branch candelabra; a warm glow flickers over each painted flame and smoke rises slowly. */
export function Candles({className='',motion=aos('zoom-in-up',2200,900),smoke=false}:{className?:string;motion?:Motion;smoke?:boolean}){
  return <span className={`tr-candles ${className}`} aria-hidden="true" {...motion}><img src={asset('tr-candelabra')} width={425} height={640} alt="" loading="lazy" decoding="async" draggable={false}/>{[1,2,3].map(flame=><i key={flame} className={`tr-flame tr-flame-${flame}`}/>)}{smoke&&<span className="tr-smoke"><i/><i/><i/></span>}</span>;
}
export function Satin({className='',delay=400}:{className?:string;delay?:number}){return <Ornament name="tr-satin" className={`tr-satin ${className}`} motion={aos('fade-up',2400,delay)}/>;}
/**
 * Rose sprays: ivory from the kit, or the maroon-and-ivory cluster (drawn for the left; the right is its mirror,
 * so its entrance is named for the left and arrives from the right). Each arrives from its own side, then sways.
 */
export function Rose({side,tone='ivory',className='',delay=1600,eager=false}:{side:'left'|'right';tone?:'ivory'|'maroon';className?:string;delay?:number;eager?:boolean}){
  const name=tone==='maroon'?'tr-roses-maroon':side==='left'?'floral-left':'floral-right';
  const kind=tone==='maroon'||side==='left'?'zoom-in-right':'zoom-in-left';
  return <Ornament name={name} className={`tr-rose tr-rose-${side} tr-rose-${tone} tr-sway ${className}`} eager={eager} motion={aos(kind,2500,delay)}/>;
}
/** A fluted ivory column with a gilded capital, framing the save-the-date stage. */
export function Pillar({side,delay=300}:{side:'left'|'right';delay?:number}){
  return <Ornament name="tr-classical-pillar" className={`tr-pillar tr-pillar-${side}`} motion={aos(side==='left'?'fade-right':'fade-left',2500,delay)}/>;
}

/** Photo seated in the carved gold arch from the kit. */
export function ArchPhoto({src,alt,fallback,priority=false,className='',motion=aos('zoom-in-up',1900,300)}:{src?:string;alt:string;fallback:string;priority?:boolean;className?:string;motion?:Motion}){
  return <figure className={`tr-arch ${className}`} {...motion}><span className="tr-arch-window"><Photo src={src} alt={alt} priority={priority} fallback={fallback}/></span><Ornament name="hero-arch" className="tr-arch-frame" eager={priority}/></figure>;
}
/** Photo inside the gold oval medallion from the kit. */
export function OvalPhoto({src,alt,fallback,className='',motion=aos('zoom-in',2500,600)}:{src?:string;alt:string;fallback:string;className?:string;motion?:Motion}){
  return <figure className={`tr-oval ${className}`} {...motion}><span className="tr-oval-window"><Photo src={src} alt={alt} fallback={fallback}/></span><Ornament name="portrait-frame" className="tr-oval-frame"/></figure>;
}
/** Rectangular gilt frame (landscape or portrait); the reference's couple and gallery frames. */
export function GiltFrame({src,alt,fallback,shape='portrait',className='',motion=aos('zoom-out',1000),children}:{src?:string;alt:string;fallback:string;shape?:'portrait'|'landscape';className?:string;motion?:Motion|null;children?:ReactNode}){
  return <figure className={`tr-gilt tr-gilt-${shape} ${className}`} {...(motion??{})}><span className="tr-gilt-window">{children??<Photo src={src} alt={alt} fallback={fallback}/>}</span><Ornament name={shape==='portrait'?'tr-frame-portrait':'tr-frame-landscape'} className="tr-gilt-frame"/></figure>;
}
/** Interlaced initials, like the reference's cover monogram. */
export function Monogram({couple,motion=aos('fade-down',2400,1800)}:{couple:InvitationConfig['couple'];motion?:Motion}){
  return <p className="tr-monogram" aria-hidden="true" {...motion}><span>{couple.bride.name.slice(0,1)}</span><span>{couple.groom.name.slice(0,1)}</span></p>;
}
/** Burgundy wax seal pressed with a rose. */
export function WaxSeal({className=''}:{className?:string}){
  return <span className={`tr-seal ${className}`} aria-hidden="true"><img src={asset('tr-wax-seal')} width={297} height={300} alt="" loading="lazy" decoding="async"/></span>;
}

/** Ivory and rose petals drifting down the page, drawn in CSS so they cost no image requests. */
export function Petals(){
  return <div className="tr-petals" aria-hidden="true">{Array.from({length:10},(_,index)=><i key={index} className={index%3===0?'tr-petal-red':undefined} style={{left:`${(index*23+7)%96}%`,'--tr-fall':`${15+(index*5)%9}s`,'--tr-fall-delay':`${-index*2.1}s`,'--tr-petal':`${9+(index*3)%7}px`} as CSSProperties}/>)}</div>;
}
