import { safeUrl, instagramUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import type { InvitationConfig, Person } from "../../lib/config-types";
import { Ornament, Section } from "../Decor";

function Portrait({person,kind,en}:{person:Person;kind:"bride"|"groom";en:boolean}){
  const name=person.fullName||person.name,photo=safeUrl(person.photo,true),instagram=instagramUrl(person.instagram);
  const initials=name.trim().split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]||"").join("");
  return <article className="ml-person" data-person={kind}>
    <p className="ml-eyebrow ml-person-role" data-ml-reveal="copy">{kind==="bride"?(en?"The bride":"Mempelai wanita"):(en?"The groom":"Mempelai pria")}</p>
    <div className="ml-person-portrait">
      <div className="ml-portrait" data-ml-reveal="portrait">
        <span className="ml-portrait-initials" aria-hidden="true">{initials}</span>
        {photo&&<img src={photo} alt={name} loading="lazy" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/>}
      </div>
      <span className="ml-person-botanical" data-ml-reveal="ornament" aria-hidden="true"><Ornament name="melayu-jasmine-corner-v6"/></span>
    </div>
    <h3 data-ml-reveal="heading">{name}</h3>
    {person.parents&&<p className="ml-person-parents" data-ml-reveal="copy">{person.parents}</p>}
    {instagram&&<a className="ml-text-link" href={instagram} target="_blank" rel="noopener noreferrer">{en?"Instagram profile":"Profil Instagram"} <span aria-hidden="true">↗</span></a>}
  </article>;
}

export default function CoupleSection({couple,locale}:{couple:InvitationConfig["couple"];locale:InvitationConfig["locale"]}){
  const en=locale==="en";
  return <Section title={en?"The happy couple":"Dua hati, satu tujuan"} className="ml-couple-section" scene="canopy">
    <Portrait person={couple.bride} kind="bride" en={en}/>
    <span className="ml-ampersand" data-ml-reveal="copy" aria-hidden="true">&amp;</span>
    <Portrait person={couple.groom} kind="groom" en={en}/>
  </Section>;
}
