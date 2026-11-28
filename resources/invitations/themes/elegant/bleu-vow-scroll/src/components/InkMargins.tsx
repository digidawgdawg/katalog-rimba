import { InkArt } from "./Ornaments";
import WarisanArt from "./WarisanArt";
const treeSections=new Set(["greeting","guestinfo","rsvp"]);
const botanicalSections=new Set(["couple","extras","lovestory","closing"]);
export default function InkMargins({sectionId,premium=false}:{sectionId:string;premium?:boolean}) {
 if(premium)return <div className={`bv-margin-art bv-premium-margins bv-margin-${sectionId}`} aria-hidden="true"><WarisanArt kind="magnolia"/>{["cover","akad","extras","lovestory","rsvp","closing"].includes(sectionId)&&<WarisanArt kind="swallow"/>}</div>;
 if(!treeSections.has(sectionId)&&!botanicalSections.has(sectionId))return null;
 return <div className="bv-margin-art" aria-hidden="true"><InkArt kind={treeSections.has(sectionId)?"tree":"botanical"}/></div>;
}
