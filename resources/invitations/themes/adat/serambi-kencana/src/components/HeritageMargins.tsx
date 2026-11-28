import { MelayuCorner, Songket } from "./Ornaments";
export default function HeritageMargins({sectionId}:{sectionId:string}) {
  if(sectionId === "cover"||sectionId === "closing") return null;
  return <div className="sk-margin-art" aria-hidden="true"><Songket/><MelayuCorner className="sk-margin-corner-left"/><MelayuCorner className="sk-margin-corner-right"/></div>;
}
