import type { InvitationConfig } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";

export default function CoverSection({couple,weddingDate,title,heroSrc,locale="id"}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;heroSrc?:string;locale?:"id"|"en"}){
  const photo=safeUrl(heroSrc,true);
  return <div className={`lv-hero ${photo?"":"lv-hero-empty"}`}>
    {photo&&<img src={photo} alt={locale==="en"?"The happy couple":"Kedua mempelai"} width={1024} height={1536} fetchPriority="high" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/>}
    <div className="lv-hero-copy"><p>{title||(locale==="en"?"Wedding invitation":"Undangan pernikahan")}</p><h1>{couple.bride.name}<em>&amp;</em>{couple.groom.name}</h1><time dateTime={weddingDate}>{formatDate(weddingDate,locale)}</time></div>
  </div>;
}
