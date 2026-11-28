import type { InvitationConfig } from "../lib/config-types";
import Photo from "./Photo";
import BotanicalSpray from "./BotanicalSpray";
export function ImperialArt({kind,className=""}:{kind:"canopy"|"frame";className?:string}) {
  return <BotanicalSpray variant={kind==="canopy"?"canopy":"corner"} className={`eb-art eb-art-${kind} ${className}`}/>;
}
export function FramedPhoto({src,alt,eager=false}:{src:string;alt:string;eager?:boolean}) {
  return <div className="eb-framed-photo"><div className="eb-photo-window"><Photo src={src} alt={alt} eager={eager}/></div><ImperialArt kind="frame"/></div>;
}
export function SectionHeading({title}:{title:string}) {return <div className="eb-section-heading"><Seal/><h2>{title}</h2><Flourish/></div>;}
export function Monogram({couple}:{couple:InvitationConfig["couple"]}) {return <span className="eb-monogram" aria-hidden="true"><span>{couple.bride.name.slice(0,1)}</span><i/><span>{couple.groom.name.slice(0,1)}</span></span>;}
export function Bloom({className=""}:{className?:string}) {return <ImperialArt kind="canopy" className={`eb-bloom ${className}`}/>;}
export function Seal() {return <svg className="eb-seal" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth=".85" aria-hidden="true"><g className="eb-seal-ink"><path d="M20 9c-9-8-16 3-10 9-9 6-1 17 7 12 5 9 17 1 12-7 9-5 2-17-6-13-1-9-13-9-13 0M20 13c-8-3-11 9-3 12 7 6 14-5 7-10-8-5-13 6-5 8 7 2 7-8 1-7M19 30v7m0-3c-8 1-11-4-10-7 7 0 11 3 10 7m1 2c7 1 10-4 9-7-6 0-10 3-9 7"/></g></svg>;}
export function Flourish() {return <svg className="eb-flourish" viewBox="0 0 100 20" fill="none" stroke="currentColor" strokeWidth=".8" aria-hidden="true"><path className="eb-flourish-ink" pathLength={1} d="M5 10h33m24 0h33M50 4c-7 4-7 8 0 12 7-4 7-8 0-12Zm-7 6h14"/></svg>;}
export function LineIcon({kind="leaf"}:{kind?:string}) {
 const paths:Record<string,string>={ceremony:"M8 32V18l12-9 12 9v14H8Zm7 0V22h10v10M17 8h6m-3-3v8",camera:"M6 13h9l3-4h7l3 4h6v19H6V13Zm14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z",gift:"M5 17h30v7H5v-7Zm3 7v11h24V24M20 17v18M20 17C3 18 8 1 17 9l3 8Zm0 0c17 1 12-16 3-8l-3 8Z",dinner:"M9 7v12m5-12v12m-10-12v12c0 6 10 6 10 0m-5 6v9m20-27c-5 0-7 9-7 14h7m0-14v27",transport:"M7 14h26v15H7V14Zm4 0 3-7h12l3 7M5 23h30M12 29v5m16-5v5M12 19h1m14 0h1",hotel:"M5 33V14m30 19V14M5 27h30M10 21v-7h20v7M5 21h30",leaf:"M9 32C9 13 18 7 31 6c0 18-8 27-22 26Zm0 0L26 12"};
 return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]??paths.leaf}/></svg>;
}
