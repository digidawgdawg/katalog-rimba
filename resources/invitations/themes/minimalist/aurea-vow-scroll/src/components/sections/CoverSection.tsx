import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { BotanicalArt, Seal, FramedPhoto } from "../Ornaments";
export default function CoverSection({couple,weddingDate,title,guest,locale="id",master=false,onOpen,heroSrc,showPhoto=false}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;showPhoto?:boolean;locale?:Locale;onOpen?:()=>void;master?:boolean}) {
 const t=getCopy(locale);
 const date=new Date(weddingDate),valid=Number.isFinite(date.getTime());
 const dateParts=valid?new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"2-digit",year:"numeric",timeZone:"Asia/Jakarta"}).formatToParts(date):[];
 const datePart=(type:string)=>dateParts.find(part=>part.type===type)?.value??"";
 return <div className={`av-cover ${master?"av-cover-static":""}`}>
  <span className="av-cover-ornament av-cover-ornament-top" aria-hidden="true"><BotanicalArt className="av-cover-foliage"/></span>
  <div className="av-cover-copy"><span className="av-cover-emblem" aria-hidden="true"><Seal/></span><p className="av-cover-title">{title||t.invitation}</p>
   {valid&&<div className="av-cover-date-art" data-elegant-skip aria-hidden="true"><span>{datePart("day")}</span><span>{datePart("month")}</span><span>{datePart("year").slice(-2)}</span></div>}
   <h1 className="av-couple-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1>
   <time dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time>
  </div>
  {showPhoto&&safeUrl(heroSrc,true)&&<div className="av-cover-user-photo"><FramedPhoto src={heroSrc!} alt={`${couple.bride.name} & ${couple.groom.name}`}/></div>}
  <div className="av-cover-invitation"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong>{onOpen&&<button type="button" className="av-button av-button-outline" onClick={onOpen}>{locale==="id"?"Lihat undangan":"Read invitation"} &darr;</button>}</div>
  <span className="av-cover-ornament av-cover-ornament-bottom" aria-hidden="true"><BotanicalArt className="av-cover-foliage-bottom"/></span>
 </div>;
}
