import type { InvitationConfig } from "../lib/config-types";
import type { ReactNode } from "react";
import { asset } from "../lib/presentation.mjs";

export function Monogram({couple}:{couple:InvitationConfig["couple"]}) {
  return <span className="rs-monogram" aria-hidden="true"><span>{couple.bride.name.slice(0,1)}</span><i/><span>{couple.groom.name.slice(0,1)}</span></span>;
}
export function Bloom({className=""}:{className?:string}) {
  return <img className={`rs-bloom ${className}`} src={asset("images/rose-spray.webp")} width={700} height={1050} alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}
export function FloralArt({kind,className=""}:{kind:"canopy"|"meadow";className?:string}) {
  return <img className={`rs-floral-art ${className}`} src={asset(`images/rose-${kind}.webp`)} width={1500} height={500} alt="" aria-hidden="true" loading="lazy" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/>;
}
export function FrameFlower({className=""}:{className?:string}) {
  return <img className={`rs-frame-flower ${className}`} src={asset("images/rose-corner.webp")} width={760} height={760} alt="" aria-hidden="true" loading="lazy" decoding="async"/>;
}
export function FloralFrame({variant,children}:{variant:"arch"|"garden"|"border"|"stationery";children:ReactNode}) {
  if(variant==="stationery")return <div className="rs-floral-scene rs-floral-stationery"><FrameFlower className="rs-frame-flower-top"/><div className="rs-scene-content">{children}</div><FrameFlower className="rs-frame-flower-bottom"/></div>;
  return <div className={`rs-floral-scene rs-floral-${variant}`}>
    {variant!=="garden"&&<FloralArt kind="canopy" className="rs-scene-canopy"/>}
    {variant==="garden"&&<img className="rs-scene-landscape" src={asset("images/rose-garden.webp")} width={1024} height={1536} alt="" aria-hidden="true" loading="lazy" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/>}
    {variant!=="border"&&<div className="rs-scene-vines" aria-hidden="true"><Bloom className="rs-scene-vine-left"/><Bloom className="rs-scene-vine-right"/></div>}
    <div className="rs-scene-content">{children}</div>
    <FloralArt kind="meadow" className="rs-scene-meadow"/>
  </div>;
}
export function Flourish() {
  return <svg className="rs-flourish" viewBox="0 0 100 20" fill="none" stroke="currentColor" strokeWidth=".8" aria-hidden="true"><path d="M4 10h32m28 0h32M50 15c-13-8-7-15 0-8 7-7 13 0 0 8Z"/></svg>;
}
export function LineIcon({kind="leaf"}:{kind?:string}) {
  const paths:Record<string,string>={ceremony:"M8 32V18l12-9 12 9v14H8Zm7 0V22h10v10M17 8h6m-3-3v8",camera:"M6 13h9l3-4h7l3 4h6v19H6V13Zm14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z",music:"M15 28V10l16-3v18M15 17l16-3M15 28c0 6-10 7-10 2s10-7 10-2Zm16-3c0 6-10 7-10 2s10-7 10-2Z",dinner:"M9 7v12m5-12v12m-10-12v12c0 6 10 6 10 0m-5 6v9m20-27c-5 0-7 9-7 14h7m0-14v27",transport:"M7 14h26v15H7V14Zm4 0 3-7h12l3 7M5 23h30M12 29v5m16-5v5M12 19h1m14 0h1",hotel:"M5 33V14m30 19V14M5 27h30M10 21v-7h20v7M5 21h30",gift:"M5 17h30v7H5v-7Zm3 7v11h24V24M20 17v18M20 17C3 18 8 1 17 9l3 8Zm0 0c17 1 12-16 3-8l-3 8Z",heart:"M20 32C-6 18 6 0 20 13c14-13 26 5 0 19Z",leaf:"M9 32C9 13 18 7 31 6c0 18-8 27-22 26Zm0 0L26 12"};
  return <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]??paths.leaf}/></svg>;
}
