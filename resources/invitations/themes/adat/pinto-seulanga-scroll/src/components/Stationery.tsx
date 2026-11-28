import {asset} from '../lib/presentation.mjs';
import type {ReactNode} from 'react';
import Photo from './Photo';
export function Heading({children,kicker}:{children:ReactNode;kicker?:string}){return <header className="ps-heading" data-ps-reveal="type">{kicker&&<p className="ps-kicker">{kicker}</p>}<h2>{children}</h2></header>;}
export function Divider(){return <span className="ps-divider" aria-hidden="true"/>;}
export function ColorSwatch({color}:{color:string}){return <span className="ps-color-swatch" style={{background:color}} aria-hidden="true"/>;}
export function GuestIcon({kind}:{kind:'transport'|'accommodation'|'note'}){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d={kind==='transport'?'M3 15v-5l3-6h12l3 6v5ZM3 10h18M5 15v4m14-4v4M6 12h2m8 0h2':kind==='accommodation'?'M2 20V5m0 10h20v5m-20-9h20v4M5 8h5v3m3-3h7v3':'M4 3h16v18H4Zm4 5h8M8 12h8m-8 4h5'}/></svg>;}
export function GiftIcon(){return <svg className="ps-gift-icon" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth=".9" aria-hidden="true"><path d="M7 17h26v17H7Zm-2-6h30v6H5Zm15 0v23M20 11C7 13 9-2 17 5l3 6Zm0 0C33 13 31-2 23 5l-3 6Z"/></svg>;}

export function PintoFrame(){return <img className="ps-frame" src={asset('pinto-frame-v1')} width="800" height="1200" alt="" aria-hidden="true" loading="lazy" decoding="async"/>;}
export function PortraitFrame({src,alt,fallback='',priority=false}:{src?:string;alt:string;fallback?:string;priority?:boolean}){
 return <div className="ps-portrait-frame" data-ps-portrait-frame><div className="ps-portrait-window"><Photo src={src} alt={alt} fallback={fallback} priority={priority}/></div><PintoFrame/></div>;
}
export function Crest({className=''}:{className?:string}){return <img className={'ps-crest '+className} src={asset('pinto-crest-v2')} width="480" height="640" alt="" aria-hidden="true" loading="lazy" decoding="async"/>;}
export function Flowers({position='bottom'}:{position?:'top'|'bottom'}){return <img className={'ps-flowers ps-flowers-'+position} src={asset('pinto-seulanga-v2')} width="600" height="800" alt="" aria-hidden="true" loading="lazy" decoding="async"/>;}
