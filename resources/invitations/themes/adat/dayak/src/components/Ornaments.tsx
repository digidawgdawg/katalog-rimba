import { createContext, useContext } from "react";
import { asset } from "../lib/presentation.mjs";
import {CarvedCorners,WeaveBand,ForestFern,BeadPendant} from "./DayakCraft";

export const DayakPremiumContext = createContext(false);

const dimensions:Record<string,[number,number]>={"dayak-frame.webp":[1086,1448],"dayak-corners.webp":[1100,1100],"dayak-crown.webp":[1400,467],"dayak-bouquet.webp":[800,800],"dayak-riverside.webp":[1024,1536],"dayak-gateway.webp":[1000,1333],"dayak-betang.webp":[1300,867],"dayak-foliage.webp":[700,1400],"dayak-weave.webp":[800,800]};
export function Art({file,className="",eager=false}:{file:string;className?:string;eager?:boolean}){
  const additions:Record<string,[number,number]>={"dayak-opening-v2.webp":[1024,1536],"dayak-portrait-spray-v2.webp":[640,585],"dayak-forest-leaf-v2.webp":[144,96]};
  const [width,height]=dimensions[file]??additions[file]??[800,800];
  return <img className={className} src={asset(`images/${file}`)} width={width} height={height} alt="" aria-hidden="true" loading={eager?"eager":"lazy"} decoding="async" onError={event=>{event.currentTarget.style.display="none";}}/>;
}
export function Flourish(){return <WeaveBand className="dy-flourish"/>;}
export function SectionHeading({children}:{children:React.ReactNode}){return <div className="dy-heading" data-dy-reveal="heading"><Flourish/><h2>{children}</h2></div>;}

export function SceneEdges({eager=false,foliage=true}:{eager?:boolean;foliage?:boolean}){
  const premium=useContext(DayakPremiumContext);
  return <div className="dy-scene-edges" aria-hidden="true">
    <CarvedCorners className="dy-page-corners"/><BeadPendant className="dy-edge-beads"/>
    {foliage&&<ForestFern className="dy-edge-fern"/>}
    {foliage&&<><Art file="dayak-foliage.webp" className="dy-foliage dy-foliage-left" eager={eager}/><Art file="dayak-foliage.webp" className="dy-foliage dy-foliage-right" eager={eager}/></>}
    {premium&&<><div className="dy-motes">{[0,1,2,3,4,5].map(index=><span key={index}/>)}</div>
      <div className="dy-falling-leaves">{[0,1,2,3,4,5].map(index=><span key={index} style={{backgroundImage:`url("${asset("images/dayak-forest-leaf-v2.webp")}")`}}/>)}</div></>}
  </div>;
}

export function BetangLandscape({className=""}:{className?:string}){
  return <div className={`dy-landscape ${className}`} data-dy-reveal="landscape" aria-hidden="true"><Art file="dayak-betang.webp"/></div>;
}
