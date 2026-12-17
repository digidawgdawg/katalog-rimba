import type { InvitationConfig, Locale } from "../../lib/config-types";
import { safeUrl, instagramUrl } from "../../lib/presentation.mjs";
import { SectionHeading } from "../Ornaments";
import Photo from "../Photo";
export default function CoupleSection({couple,locale}:{couple:InvitationConfig["couple"];locale:Locale}) {
 return <div className="jg-section-inner jg-couple"><SectionHeading title={locale==="id"?"Kedua Mempelai":"The happy couple"}/><div className="jg-people">{[couple.bride,couple.groom].map((person,index)=><article key={index} data-jg-motion-skip>
  {safeUrl(person.photo,true)?<div className={`jg-person-photo ${person.photo.includes("/demo-couple.webp")?"jg-person-demo":""}`} data-jg-reveal={index===0?"left":"right"} data-jg-ambient><Photo src={person.photo} alt={person.fullName||person.name}/></div>:<div className="jg-person-initial" aria-hidden="true">{person.name.slice(0,1)}</div>}
  <p className="jg-person-nick" data-jg-reveal="zoom" aria-hidden="true">{person.name}</p><p className="jg-person-role" data-jg-reveal="up">{locale==="id"?index===0?"Mempelai wanita":"Mempelai pria":index===0?"The bride":"The groom"}</p><h3 data-jg-reveal="down">{person.fullName||person.name}</h3>{person.parents&&<p data-jg-reveal="down">{person.parents}</p>}{instagramUrl(person.instagram)&&<a className="jg-text-link" href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer">@{new URL(instagramUrl(person.instagram)).pathname.split("/").filter(Boolean)[0]}</a>}
 </article>)}</div></div>;
}
