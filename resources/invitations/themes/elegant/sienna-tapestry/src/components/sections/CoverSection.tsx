import type { InvitationConfig } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";
import { Damask, Flourish } from "../Ornaments";

export default function CoverSection({couple,weddingDate,title,heroSrc,locale="id"}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;heroSrc?:string;locale?:"id"|"en"}){
  const photo=safeUrl(heroSrc,true);
  return <div className={`st-hero ${photo?"":"st-hero-empty"}`}>
    {photo&&<figure className="st-cover-photo"><img src={photo} alt={locale==="en"?"The happy couple":"Kedua mempelai"} width={1024} height={1536} fetchPriority="high" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/></figure>}
    <div className="st-hero-copy"><p>{title||(locale==="en"?"Wedding invitation":"Undangan pernikahan")}</p><h1><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><Flourish/><time dateTime={weddingDate}>{formatDate(weddingDate,locale)}</time></div><Damask/>
  </div>;
}
