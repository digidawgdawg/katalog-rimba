import { BotanicalSprig, Batik } from "./Ornaments";
export default function HeritageMargins({sectionId}:{sectionId:string}) {
  if(sectionId === "cover") return null;
  return <div className="sp-margin-art" aria-hidden="true"><BotanicalSprig className="sp-margin-left"/><Batik/><BotanicalSprig className="sp-margin-right"/></div>;
}
