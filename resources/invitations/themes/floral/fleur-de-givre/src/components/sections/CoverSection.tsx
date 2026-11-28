import type { InvitationConfig } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";
import { CoverBotanicals } from "../Ornaments";

export default function CoverSection({couple,weddingDate,title,heroSrc,locale="id"}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;heroSrc?:string;locale?:"id"|"en"}){
  const photo=safeUrl(heroSrc,true);
  return <div className={`fg-hero ${photo?"":"fg-hero-empty"}`}><CoverBotanicals/><div className="fg-hero-copy">
    <p className="fg-cover-title">{title||(locale==="en"?"Wedding invitation":"Undangan Pernikahan")}</p>
    <h1><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1>
    <p className="fg-cover-invitation">{locale==="en"?"We invite you to celebrate with us":"Dengan bahagia, kami mengundang Anda"}</p>
    <time dateTime={weddingDate}>{formatDate(weddingDate,locale)}</time>
    {photo&&<figure className="fg-cover-photo"><img src={photo} alt={locale==="en"?"The happy couple":"Kedua mempelai"} width={1024} height={1536} fetchPriority="high" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/></figure>}
  </div></div>;
}
