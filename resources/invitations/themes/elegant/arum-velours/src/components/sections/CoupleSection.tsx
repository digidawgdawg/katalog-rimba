import { Fragment } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { safeUrl, instagramUrl } from "../../lib/presentation.mjs";
import { OvalPortrait, SectionHeading } from "../Ornaments";

/** The bride and groom in gold oval frames whose rose sprays face each other, joined by a script ampersand. */
export default function CoupleSection({couple,locale}:{couple:InvitationConfig["couple"];locale:Locale}) {
 return <div className="ar-section-inner ar-couple"><SectionHeading kicker={locale==="id"?"Dengan penuh syukur":"With grateful hearts"} title={locale==="id"?"Kedua Mempelai":"Bride & Groom"}/><div className="ar-people">{[couple.bride,couple.groom].map((person,index)=><Fragment key={index}>
  {index===1&&<p className="ar-people-amp" aria-hidden="true" data-ar-reveal="zoom-in">&amp;</p>}
  <article className={`ar-person ar-person-${index?"groom":"bride"}`} data-ar-motion-skip>
   {safeUrl(person.photo,true)?<div className="ar-person-photo" data-ar-reveal={index===0?"fade-up-right":"fade-up-left"}><OvalPortrait src={person.photo} alt={person.fullName||person.name} mirror={index===1}/></div>:<div className="ar-person-initial" aria-hidden="true">{person.name.slice(0,1)}</div>}
   <p className="ar-person-role" data-ar-reveal="fade-up" data-ar-delay="300">{locale==="id"?index===0?"Mempelai wanita":"Mempelai pria":index===0?"The bride":"The groom"}</p>
   <h3 className="ar-person-name" data-ar-reveal="zoom-in" data-ar-delay="500">{person.name}</h3>
   {person.fullName&&person.fullName!==person.name&&<p className="ar-person-full" data-ar-reveal="fade-up" data-ar-delay="700">{person.fullName}</p>}
   {person.parents&&<p className="ar-person-parents" data-ar-reveal="fade-up" data-ar-delay="900">{person.parents}</p>}
   {instagramUrl(person.instagram)&&<a className="ar-text-link" href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer">@{new URL(instagramUrl(person.instagram)).pathname.split("/").filter(Boolean)[0]}</a>}
  </article></Fragment>)}</div></div>;
}
