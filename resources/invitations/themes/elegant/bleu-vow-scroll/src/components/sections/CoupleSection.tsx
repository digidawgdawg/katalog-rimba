import type { InvitationConfig, Locale } from "../../lib/config-types";
import { safeUrl, instagramUrl } from "../../lib/presentation.mjs";
import { SectionHeading } from "../Ornaments";
import Photo from "../Photo";
export default function CoupleSection({couple,locale}:{couple:InvitationConfig["couple"];locale:Locale}) {
 return <div className="bv-section-inner bv-couple"><SectionHeading title={locale==="id"?"Kedua Mempelai":"The happy couple"}/><div className="bv-people">{[couple.bride,couple.groom].map((person,index)=><article key={index}>
  {safeUrl(person.photo,true)?<div className={`bv-person-photo ${person.photo.includes("/demo-couple.webp")?"bv-person-demo":""}`}><Photo src={person.photo} alt={person.fullName||person.name}/></div>:<div className="bv-person-initial" aria-hidden="true">{person.name.slice(0,1)}</div>}
  <p className="bv-person-role">{locale==="id"?index===0?"Mempelai wanita":"Mempelai pria":index===0?"The bride":"The groom"}</p><h3>{person.fullName||person.name}</h3>{person.parents&&<p>{person.parents}</p>}{instagramUrl(person.instagram)&&<a className="bv-text-link" href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer">@{new URL(instagramUrl(person.instagram)).pathname.split("/").filter(Boolean)[0]}</a>}
 </article>)}</div></div>;
}
