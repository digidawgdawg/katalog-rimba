import type {InvitationConfig,Locale} from "../../lib/config-types";
import {getCopy} from "../../lib/i18n";
import {DateMark,FramedPhoto,Flourish} from "../Ornaments";
export default function CoverSection({couple,weddingDate,title,guest,locale="id",master=false,onOpen,heroSrc}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;showPhoto?:boolean;locale?:Locale;onOpen?:()=>void;master?:boolean}){
 const t=getCopy(locale);
 return <div className={"ln-cover "+(master?"ln-cover-static":"")}>
  <div className="ln-cover-photo"><FramedPhoto src={heroSrc||""} alt={couple.bride.name+" & "+couple.groom.name} eager/><div className="ln-cover-copy"><p>{title||t.invitation}</p><h1 className="ln-couple-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1></div></div>
  <div className="ln-cover-date"><p>{locale==="id"?"Satu hari.\nAwal selamanya.":"One day.\nOur forever begins."}</p><DateMark date={weddingDate} locale={locale}/></div>
  <div className="ln-cover-invitation"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong>{onOpen&&<button type="button" className="ln-button" onClick={onOpen}>{locale==="id"?"Menuju hari bahagia":"Our celebration"} <span aria-hidden="true">&#8595;</span></button>}</div><Flourish/>
 </div>;
}
