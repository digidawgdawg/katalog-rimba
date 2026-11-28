import type {ReactNode} from "react";
import {asset} from "../lib/presentation.mjs";

type Stem="rose"|"hydrangea"|"amaranthus"|"calla"|"sweetpea"|"blossom";
const sizes:Record<Stem,[number,number]>={rose:[620,930],hydrangea:[480,720],amaranthus:[300,450],calla:[400,600],sweetpea:[460,690],blossom:[440,440]};
export function RoseStem({kind,className="",eager=false}:{kind:Stem;className?:string;eager?:boolean}){
  const [width,height]=sizes[kind];
  return <span className={`rs-stem rs-stem-${kind} ${className}`} data-rs-botanical={kind} aria-hidden="true">
    <img src={asset(`images/roseraie-${kind}-v2.webp`)} width={width} height={height} alt="" loading={eager?"eager":"lazy"} decoding="async" draggable={false}/>
  </span>;
}
export function AtelierBloom({className=""}:{className?:string}){
  return <RoseStem kind="blossom" className={`rs-bloom ${className}`}/>;
}
export function AtelierFrameFlower(){return <AtelierBloom className="rs-frame-flower"/>;}
export function RosePlanting({className=""}:{className?:string}){
  return <div className={`rs-planting ${className}`} aria-hidden="true">
    <RoseStem kind="rose" className="rs-plant-rose"/>
    <RoseStem kind="hydrangea" className="rs-plant-hydrangea"/>
    <RoseStem kind="sweetpea" className="rs-plant-sweetpea"/>
    <RoseStem kind="calla" className="rs-plant-calla"/>
    <RoseStem kind="amaranthus" className="rs-plant-amaranthus"/>
  </div>;
}
export function RoseFrame({variant,children}:{variant:"arch"|"garden"|"border"|"stationery";children:ReactNode}){
  return <div className={`rs-floral-scene rs-atelier rs-atelier-${variant}`} data-rs-botanical-scene>
    <div className="rs-atelier-top" aria-hidden="true"><RoseStem kind="rose" className="rs-atelier-rose"/><RoseStem kind="amaranthus" className="rs-atelier-trail"/><RoseStem kind="sweetpea" className="rs-atelier-sweetpea"/></div>
    <div className="rs-scene-content">{children}</div>
    <div className="rs-atelier-bottom" aria-hidden="true"><RoseStem kind="hydrangea" className="rs-atelier-hydrangea"/><RoseStem kind="calla" className="rs-atelier-calla"/><RoseStem kind="blossom" className="rs-atelier-blossom"/></div>
  </div>;
}
