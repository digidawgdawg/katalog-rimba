import PaintedBotanical from "./PaintedBotanical";
/** Both bottom corners become one garden bed growing up from the section edge; a lone corner keeps a single tall rose. */
export default function SectionDecor({corners=["bl","br"],size="clamp(110px,28vw,180px)",opacity=.8,zIndex=1}:{corners?:("tl"|"tr"|"bl"|"br")[];size?:string;opacity?:number;zIndex?:number}) {
  if(corners.includes("bl")&&corners.includes("br")){return <div className="pavilion-garden-bed" aria-hidden="true" data-enter="bottom" style={{opacity,zIndex}}><PaintedBotanical file="BottomGardenCluster.webp"/></div>;}
  return <>{corners.map((c,i)=><div key={c} className={`pavilion-corner pavilion-corner-${c}`} aria-hidden="true" data-enter={c} style={{width:size,opacity,zIndex}}><PaintedBotanical file="TallSwayBloom2.webp" sway={i}/></div>)}</>;
}
