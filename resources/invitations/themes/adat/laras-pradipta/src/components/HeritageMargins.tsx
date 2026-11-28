import { Floral, Batik } from "./Ornaments";
export default function HeritageMargins({sectionId}:{sectionId:string}) {
  if(sectionId === "cover") return null;
  return <div className="lp-margin-art" aria-hidden="true"><Batik/><Floral className="lp-margin-floral"/></div>;
}
