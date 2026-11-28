import type {Locale} from "../lib/config-types";
import {formatDate} from "../lib/presentation.mjs";
import Photo from "./Photo";
export function FramedPhoto({src,alt,eager=false}:{src:string;alt:string;eager?:boolean}){return <div className="fv-framed-photo"><Photo src={src} alt={alt} eager={eager}/></div>;}
export function SectionHeading({title}:{title:string}){return <header className="fv-section-heading"><h2><span>{title}</span></h2></header>;}
export function DateMark({date,locale="id",timeZone="Asia/Jakarta"}:{date:string;locale?:Locale;timeZone?:string}){
 const value=new Date(date);if(!date||!Number.isFinite(value.getTime()))return null;
 let parts:Intl.DateTimeFormatPart[];try{parts=new Intl.DateTimeFormat(locale,{timeZone,day:"2-digit",month:"2-digit",year:"numeric"}).formatToParts(value);}catch{return null;}
 const get=(kind:string)=>parts.find(part=>part.type===kind)?.value;
 return <time className="fv-date-mark" dateTime={date} aria-label={formatDate(date,locale)} data-elegant-skip><span>{get("day")}</span><span>{get("month")}</span><span>{get("year")}</span></time>;
}
export function Flourish(){return <svg className="fv-flourish" viewBox="0 0 140 48" fill="none" aria-hidden="true" data-fv-ink="true" data-elegant-skip="true"><path className="fv-ink-stroke" d="M8 39C44 16 25-2 15 8 5-4-5 13 13 27l17 13C54 19 51 1 40 7c-9-7-17 4-10 14 8 12 23 17 42 17h60" pathLength="1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>;}
export function Seal(){return <Flourish/>;}
export function Bloom(){return <Flourish/>;}
export function LineIcon({kind="heart"}:{kind?:string}) {
 const paths:Record<string,string>={gift:"M5 17h30v7H5v-7Zm3 7v11h24V24M20 17v18M20 17C3 18 8 1 17 9l3 8Zm0 0c17 1 12-16 3-8l-3 8Z",camera:"M6 13h9l3-4h7l3 4h6v19H6V13Zm14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z",transport:"M7 14h26v15H7V14Zm4 0 3-7h12l3 7M5 23h30M12 29v5m16-5v5M12 19h1m14 0h1",hotel:"M5 33V14m30 19V14M5 27h30M10 21v-7h20v7M5 21h30",heart:"M20 33C-4 17 8 0 20 12 32 0 44 17 20 33Z"};
 return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]??paths.heart}/></svg>;
}
