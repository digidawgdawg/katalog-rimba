import type { InvitationConfig } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";
import { CoverBotanicals, Seal } from "../Ornaments";

export default function CoverSection({couple,weddingDate,title,heroSrc,locale="id"}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;heroSrc?:string;locale?:"id"|"en"}){
  const photo=safeUrl(heroSrc,true),day=weddingDate.slice(0,10),date=new Date(day+"T12:00:00Z");
  const valid=/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===day;
  return <div className={`jl-hero ${photo?"":"jl-hero-empty"}`}><div className="jl-hero-copy">
    <p className="jl-cover-title">{title||(locale==="en"?"Wedding invitation":"Undangan Pernikahan")}</p>
    <h1><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><Seal/>
    {valid&&<time className="jl-date-row" dateTime={weddingDate} aria-label={formatDate(weddingDate,locale)}><span>{new Intl.DateTimeFormat(locale==="en"?"en-GB":"id-ID",{month:"long",timeZone:"UTC"}).format(date)}</span><b>{String(date.getUTCDate()).padStart(2,"0")}</b><span>{date.getUTCFullYear()}</span></time>}
    {photo&&<figure className="jl-cover-photo"><img src={photo} alt={locale==="en"?"The happy couple":"Kedua mempelai"} width={1024} height={1536} fetchPriority="high" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/></figure>}
  </div><CoverBotanicals/></div>;
}
