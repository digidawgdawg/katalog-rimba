import { GununganLace, HeritageArt } from "./Ornaments";

/** Every section is a tall cream arch with a thick sogan-wood rim; a lace gunungan watermark and a
 *  faded joglo sit inside it. The grove, the paper and the roses live on the fixed stage behind
 *  the scroll (HeritageStage), so only the arch travels with the content. */
/** The arch arrives whole and slowly, like the reference's cards: story cards slide in from the left,
 *  the gift and reply cards rise, every other card drops into place. */
const panelEntrance=(sectionId:string)=>sectionId==="lovestory"||sectionId==="gallery"?"panel-left":sectionId==="gift"||sectionId==="rsvp"?"panel-up":"panel";
export default function HeritageMargins({sectionId}:{sectionId:string}) {
  if(sectionId === "cover") return null;
  return <div className="jg-margin-art" aria-hidden="true">
    <span className="jg-arch-panel" data-jg-reveal={panelEntrance(sectionId)}><GununganLace className="jg-panel-lace"/><HeritageArt kind="joglo" className="jg-panel-joglo"/></span>
  </div>;
}
