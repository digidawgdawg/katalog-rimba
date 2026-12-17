import PaintedBotanical from "./PaintedBotanical";
export default function TopFrame({opacity=1,maxWidth=560,zIndex=2}:{file?:string;opacity?:number;maxWidth?:number;zIndex?:number}) {return <div className="pavilion-canopy" aria-hidden="true" data-enter="top" style={{maxWidth,opacity,zIndex}}><PaintedBotanical file="TopBotanicalCanopy.webp" className="pavilion-canopy-art"/></div>;}
