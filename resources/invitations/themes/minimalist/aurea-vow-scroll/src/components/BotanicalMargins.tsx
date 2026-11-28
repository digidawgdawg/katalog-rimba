import { BotanicalArt } from "./Ornaments";
const treeSections=new Set(["greeting","guestinfo","rsvp"]);
const botanicalSections=new Set(["couple","extras","lovestory","closing"]);
export default function BotanicalMargins({sectionId}:{sectionId:string}) {
 if(!treeSections.has(sectionId)&&!botanicalSections.has(sectionId))return null;
 return <div className="av-margin-art" aria-hidden="true"><BotanicalArt kind={treeSections.has(sectionId)?"tree":"botanical"}/></div>;
}
