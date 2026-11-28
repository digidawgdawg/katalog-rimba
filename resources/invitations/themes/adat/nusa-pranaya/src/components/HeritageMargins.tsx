import { Floral, Batik } from "./Ornaments";
export default function HeritageMargins({sectionId}:{sectionId:string}) {
  if(sectionId === "cover") return null;
  return <div className="np-margin-art" aria-hidden="true"><Batik/><Floral className="np-margin-floral"/></div>;
}
