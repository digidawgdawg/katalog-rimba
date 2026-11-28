import type { ReactNode } from "react";

export const asset=(name:string)=>`${process.env.NEXT_PUBLIC_RENDERER_BASE||"/assets/renderers/melayu"}/images/${name}.webp`;

export function Ornament({name="melayu-flowerbed-v3",className=""}:{name?:string;className?:string}){
  return <img className={`ml-ornament ${className}`} src={asset(name)} alt="" aria-hidden="true" draggable={false} loading="lazy" decoding="async"/>;
}

export function Section({title,children,dark=false,className="",scene="garden"}:{title?:string;children:ReactNode;dark?:boolean;className?:string;scene?:"garden"|"canopy"|"flowerbed"}){
  return <div className={`ml-section ${className}`} data-surface={dark?"emerald":"paper"} data-garden-scene={scene}>
    <div className="ml-garden-scene" aria-hidden="true">
      {scene!=="flowerbed"&&<div className="ml-garden-canopy" data-ml-depth="canopy"><span className="ml-garden-arrival" data-ml-reveal="canopy"><Ornament name="melayu-canopy-v3" className="ml-garden-art"/></span></div>}
      {scene!=="canopy"&&<div className="ml-garden-flowerbed" data-ml-depth="flowerbed"><span className="ml-garden-arrival" data-ml-reveal="flowerbed"><Ornament className="ml-garden-art"/></span></div>}
    </div>
    <div className="ml-section-inner">{title&&<header className="ml-section-heading"><span className="ml-heading-flourish" data-ml-reveal="ornament" aria-hidden="true"><Ornament name="melayu-songket-v2"/></span><h2 className="ml-title" data-ml-reveal="heading">{title}</h2></header>}{children}</div>
  </div>;
}
