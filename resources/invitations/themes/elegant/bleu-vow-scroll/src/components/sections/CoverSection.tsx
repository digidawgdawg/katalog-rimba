import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { InkArt } from "../Ornaments";
export default function CoverSection({couple,weddingDate,title,guest,locale="id",master=false,onOpen}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;locale?:Locale;onOpen?:()=>void;master?:boolean}) {
 const t=getCopy(locale);
 return <div className={`bv-cover ${master?"bv-cover-static":""}`}>
  <div className="bv-cover-copy"><p className="bv-cover-title">{title||t.invitation}</p><InkArt kind="pavilion" className="bv-cover-pavilion"/>
   <h1 className="bv-couple-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1>
   <time dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time>
  </div>
  <div className="bv-cover-invitation"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong>{onOpen&&<button type="button" className="bv-button" onClick={onOpen}>{locale==="id"?"Lihat undangan":"Read invitation"} &darr;</button>}</div>
 </div>;
}
