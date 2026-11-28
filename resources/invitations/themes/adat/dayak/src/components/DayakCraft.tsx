import {asset} from "../lib/presentation.mjs";

export function CarvedCorners({className=""}:{className?:string}){
  return <span className={`dy-carved-corners ${className}`} aria-hidden="true">
    <img src={asset("images/dayak-corner-v3.webp")} width={760} height={741} alt="" loading="lazy" decoding="async" draggable={false}/>
    <img src={asset("images/dayak-corner-v3.webp")} width={760} height={741} alt="" loading="lazy" decoding="async" draggable={false}/>
  </span>;
}
export function WeaveBand({className=""}:{className?:string}){
  return <img className={`dy-weave-band ${className}`} src={asset("images/dayak-band-v3.webp")} width={1100} height={75} alt="" aria-hidden="true" decoding="async" draggable={false}/>;
}
export function ForestFern({className=""}:{className?:string}){
  return <span className={`dy-forest-fern ${className}`} aria-hidden="true"><img src={asset("images/dayak-fern-v3.webp")} width={480} height={734} alt="" loading="lazy" decoding="async" draggable={false}/></span>;
}
export function BeadPendant({className=""}:{className?:string}){
  return <span className={`dy-bead-pendant ${className}`} aria-hidden="true"><img src={asset("images/dayak-beads-v3.webp")} width={230} height={1497} alt="" loading="lazy" decoding="async" draggable={false}/></span>;
}
export function Hornbill({className=""}:{className?:string}){
  return <img className={`dy-hornbill ${className}`} src={asset("images/dayak-hornbill-v3.webp")} width={520} height={702} alt="" aria-hidden="true" loading="lazy" decoding="async" draggable={false}/>;
}
