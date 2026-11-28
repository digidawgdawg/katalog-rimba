import type { InvitationConfig, Locale } from "../../lib/config-types";
import { safeUrl, instagramUrl } from "../../lib/presentation.mjs";
import { SectionHeading, FramedPhoto, Songket } from "../Ornaments";
export default function CoupleSection({couple,locale}:{couple:InvitationConfig["couple"];locale:Locale}) {
 return <div className="sk-section-inner sk-couple"><SectionHeading title={locale==="id"?"Kedua Mempelai":"The happy couple"}/><div className="sk-people">{[couple.bride,couple.groom].map((person,index)=><article key={index}>
  {safeUrl(person.photo,true)?<div className="sk-person-portrait"><FramedPhoto src={person.photo} alt={person.fullName||person.name}/></div>:<div className="sk-person-initial" aria-hidden="true">{person.name.slice(0,1)}</div>}
  <div className="sk-person-copy"><p className="sk-person-role">{locale==="id"?index===0?"Mempelai wanita":"Mempelai pria":index===0?"The bride":"The groom"}</p><h3>{person.fullName||person.name}</h3>{person.parents&&<p>{person.parents}</p>}{instagramUrl(person.instagram)&&<a className="sk-text-link" href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer">@{new URL(instagramUrl(person.instagram)).pathname.split("/").filter(Boolean)[0]}</a>}</div>{index===0&&<Songket className="sk-person-divider"/>}
 </article>)}</div></div>;
}
