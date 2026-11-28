import type { CSSProperties } from "react";
import { asset } from "../lib/presentation.mjs";

export default function BotanicalArt({className=""}:{className?:string}){
  return <span className={`ca-botanical ${className}`} data-celeste-ambient aria-hidden="true">
    {["olive","clematis","rose"].map((flower,index)=><span className={`ca-stem-slot ca-stem-${flower}`} key={flower}>
      <img src={asset(`images/refresh-v2/${flower}.webp`)} width={440} height={660} alt="" loading="lazy" decoding="async" style={{"--ca-stem-duration":`${12+index*3}s`,"--ca-stem-phase":`${index*-3.1}s`} as CSSProperties}/>
    </span>)}
  </span>;
}

export function Butterfly({className=""}:{className?:string}){
  return <span className={`ca-butterfly ${className}`} data-celeste-ambient aria-hidden="true"><img src={asset("images/refresh-v2/butterfly.webp")} width={256} height={256} alt="" loading="lazy" decoding="async"/></span>;
}
