"use client";

import {useEffect, useState, type CSSProperties, type RefObject} from "react";
import {asset} from "@/lib/assets";
import {installKencanaEffects, warisanEffectsAllowed} from "@/lib/warisan-effects";

export default function WarisanEffects({shell,mode,premium,animation}:{shell:RefObject<HTMLDivElement|null>;mode:string;premium?:boolean;animation?:boolean|null}) {
  const [reduced,setReduced]=useState(()=>typeof window!=="undefined"&&typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [choice,setChoice]=useState<boolean|null>(null);
  const allowed=warisanEffectsAllowed(mode,premium,animation),enabled=allowed&&(choice??!reduced);
  useEffect(()=>{
    if(typeof window.matchMedia!=="function")return;
    const preference=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>{setReduced(preference.matches);setChoice(null);};
    update();preference.addEventListener("change",update);
    return()=>preference.removeEventListener("change",update);
  },[]);
  useEffect(()=>{if(!allowed)setChoice(null);},[allowed]);
  useEffect(()=>{if(shell.current)return installKencanaEffects(shell.current,enabled);},[shell,enabled]);
  if(!allowed)return null;
  return <>
    <div className="ik-warisan-effects" aria-hidden="true">
      {[0,1].map(index=><div className={`ik-gold-pendant ik-gold-pendant-${index===0?"left":"right"}`} key={index}><img src={asset("kencana-pendant-v2.webp")} alt="" width={300} height={1540} decoding="async" draggable={false}/></div>)}
      {Array.from({length:8},(_,index)=><span className="ik-gold-petal" key={index} style={{left:`${(index*37+7)%100}%`,backgroundImage:`url("${asset("kencana-spark-v2.webp")}")`,"--ik-gold-size":`${12+index%4*2}px`,"--ik-gold-duration":`${24+index%4*3}s`,"--ik-gold-delay":`${-index*3.1}s`,"--ik-gold-drift":`${index%2===0?35:-28}px`} as CSSProperties}/>)}
    </div>
    <button type="button" className="ik-gold-toggle" aria-pressed={enabled} onClick={()=>setChoice(!enabled)}>{enabled?"Jeda efek emas":"Aktifkan efek emas"}</button>
  </>;
}
