import { useEffect } from "react";
import { art, Pepohonan } from "./Ornaments";

/** Rooms whose rose bouquet blooms in the right-hand corner; the rest bloom on the left. */
const RIGHT = new Set(["greeting", "lovestory", "video", "resepsi", "extras", "gift", "closing"]);

/** The grove stays still behind the scroll, like Arum Velours' pinned stage: sepia paper, a ceplok
 *  veil and the pale trees never move with the content. The trees step in once the cover has gone,
 *  and a rose bouquet re-blooms in the opposite bottom corner as each room arrives, instead of a
 *  paper band with its own trees and roses sliding past with every section. */
export default function HeritageStage({active}:{active:string}) {
  return <div className="jg-stage" data-jg-stage="" data-jg-ambient data-room={active === "cover" ? "cover" : "room"} data-side={RIGHT.has(active) ? "right" : "left"} aria-hidden="true">
    <span className="jg-stage-paper"/>
    <span className="jg-stage-veil"/>
    <Pepohonan side="left" className="jg-stage-trees"/>
    <Pepohonan side="right" className="jg-stage-trees"/>
    {(["left", "right"] as const).map(side => <span key={side} className={`jg-stage-bouquet jg-stage-bouquet-${side}`}><img src={art("corner-bouquet.webp")} alt="" width="640" height="640" loading="lazy" decoding="async"/></span>)}
  </div>;
}

/** Bridges the scroll reader's active room to the stage without re-rendering the sections. */
export function ActiveRoom({id,onChange}:{id:string;onChange:(id:string)=>void}) {
  useEffect(()=>{onChange(id);},[id,onChange]);
  return null;
}
