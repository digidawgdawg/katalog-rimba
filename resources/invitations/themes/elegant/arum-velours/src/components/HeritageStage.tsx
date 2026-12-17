import { useEffect } from "react";
import { Corner, Petals } from "./Ornaments";

/** Rooms whose paper is warm linen; their roses take the opposite diagonal. */
const LINEN = new Set(["greeting", "lovestory", "video", "akad", "resepsi", "extras", "gift"]);
const PETALS = new Set(["cover", "greeting", "couple", "akad", "rsvp", "closing"]);

/** The stage stays still behind the scroll, like the reference's pinned backgrounds: the paper
 *  tone crossfades and the rose corners re-bloom on the other diagonal as each room arrives,
 *  instead of a tinted band and its flowers sliding past with the content. */
export default function HeritageStage({active}:{active:string}) {
  const linen = LINEN.has(active);
  return <div className="ar-stage" data-ar-stage="" data-ar-ambient data-tone={linen ? "linen" : "ivory"} data-petals={PETALS.has(active) ? "on" : "off"} aria-hidden="true">
    <span className="ar-stage-paper"/>
    <span className="ar-stage-linen"/>
    <Corner position="tl" eager className="ar-stage-corner ar-stage-ivory"/>
    <Corner position="br" eager className="ar-stage-corner ar-stage-ivory"/>
    <Corner position="tr" className="ar-stage-corner ar-stage-linen-corner"/>
    <Corner position="bl" className="ar-stage-corner ar-stage-linen-corner"/>
    <Petals count={10} className="ar-stage-petals"/>
  </div>;
}

/** Bridges the scroll reader's active room to the stage without re-rendering the sections. */
export function ActiveRoom({id,onChange}:{id:string;onChange:(id:string)=>void}) {
  useEffect(()=>{onChange(id);},[id,onChange]);
  return null;
}
