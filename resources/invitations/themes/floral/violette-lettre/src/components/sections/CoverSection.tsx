import type { InvitationConfig } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";
import { Birds, Flourish } from "../Ornaments";

export default function CoverSection({couple,weddingDate,title,heroSrc,locale="id"}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;heroSrc?:string;locale?:"id"|"en"}){
  const photo=safeUrl(heroSrc,true);
  return <div className={`vl-hero ${photo?"":"vl-hero-empty"}`}><div className="vl-hero-copy">
    <p className="vl-cover-title">{title||(locale==="en"?"Wedding invitation":"Undangan Pernikahan")}</p>
    <h1><span>{couple.bride.name}</span><em>&amp;</em><span className="vl-script-name">{couple.groom.name}</span></h1><Flourish/><time dateTime={weddingDate}>{formatDate(weddingDate,locale)}</time>
    {photo&&<figure className="vl-cover-photo"><img src={photo} alt={locale==="en"?"The happy couple":"Kedua mempelai"} width={1024} height={1536} fetchPriority="high" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/></figure>}
  </div><div className="vl-hero-birds"><Birds/></div></div>;
}
