import type {InvitationConfig} from "../lib/config-types";
import {asset} from "../lib/presentation.mjs";
import Photo from "./Photo";
export function EnvelopeArt({className=""}:{className?:string}){return <img className={"vv-envelope-art "+className} src={asset("images/ivory-envelope.webp")} width="1000" height="690" alt="" aria-hidden="true" decoding="async"/>;}
export function LaceArt({className=""}:{className?:string}){return <img className={"vv-lace-art "+className} src={asset("images/lace-frame.webp")} width="1000" height="1333" alt="" aria-hidden="true" decoding="async" loading="lazy"/>;}
export function FramedPhoto({src,alt,eager=false}:{src:string;alt:string;eager?:boolean}){return <div className="vv-framed-photo"><div className="vv-photo-window"><Photo src={src} alt={alt} eager={eager}/></div><LaceArt/></div>;}
export function SectionHeading({title}:{title:string}){return <header className="vv-section-heading"><h2>{title}</h2></header>;}
export function Monogram({couple}:{couple:InvitationConfig["couple"]}){return <div className="vv-monogram" data-elegant-skip aria-hidden="true"><span>{couple.bride.name.trim().slice(0,1)}<i>&amp;</i>{couple.groom.name.trim().slice(0,1)}</span></div>;}
export function Flourish(){return <svg className="vv-flourish" viewBox="0 0 80 12" fill="none" aria-hidden="true"><path d="M4 6h26m20 0h26M35 6l5-3 5 3-5 3Z" stroke="currentColor" strokeWidth=".7"/></svg>;}
export function Seal(){return <span className="vv-seal" aria-hidden="true">&amp;</span>;}
export function Bloom(){return <Flourish/>;}
export function LineIcon({kind="leaf"}:{kind?:string}) {
 const paths:Record<string,string>={gift:"M5 17h30v7H5v-7Zm3 7v11h24V24M20 17v18M20 17C3 18 8 1 17 9l3 8Zm0 0c17 1 12-16 3-8l-3 8Z",camera:"M6 13h9l3-4h7l3 4h6v19H6V13Zm14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z",transport:"M7 14h26v15H7V14Zm4 0 3-7h12l3 7M5 23h30M12 29v5m16-5v5M12 19h1m14 0h1",hotel:"M5 33V14m30 19V14M5 27h30M10 21v-7h20v7M5 21h30",leaf:"M9 32C9 13 18 7 31 6c0 18-8 27-22 26Zm0 0L26 12"};
 return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]??paths.leaf}/></svg>;
}
