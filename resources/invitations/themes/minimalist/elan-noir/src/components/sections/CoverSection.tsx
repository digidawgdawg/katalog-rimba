import type { InvitationConfig } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";

export default function CoverSection({couple,weddingDate,title,heroSrc,locale="id"}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;heroSrc?:string;locale?:"id"|"en"}){
  const photo=safeUrl(heroSrc,true);
  const initials=[couple.bride.name,couple.groom.name].map(name=>Array.from(name.trim())[0]||"");
  return <div className={`enr-hero ${photo?"":"enr-hero-empty"}`}>
    {photo&&<figure className="enr-cover-photo"><img src={photo} alt={locale==="en"?"The happy couple":"Kedua mempelai"} width={1024} height={1536} fetchPriority="high" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/></figure>}
    <div className="enr-hero-copy"><h1>{title||(locale==="en"?"Wedding":"Pernikahan")}</h1><p className="enr-cover-caption">{couple.bride.name} &amp; {couple.groom.name}</p>
      <span className="enr-cover-monogram" aria-hidden="true">{initials[0]}<i>{initials[1]}</i></span>
      <div className="enr-cover-signature"><p><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></p><time dateTime={weddingDate}>{formatDate(weddingDate,locale)}</time></div>
    </div>
  </div>;
}
