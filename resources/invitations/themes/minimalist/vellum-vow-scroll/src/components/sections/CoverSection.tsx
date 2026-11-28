import type {InvitationConfig,Locale} from "../../lib/config-types";
import {formatDate,safeUrl} from "../../lib/presentation.mjs";
import {getCopy} from "../../lib/i18n";
import {Monogram,EnvelopeArt,FramedPhoto} from "../Ornaments";
export default function CoverSection({couple,weddingDate,title,guest,locale="id",master=false,onOpen,heroSrc,showPhoto=false}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;showPhoto?:boolean;locale?:Locale;onOpen?:()=>void;master?:boolean}){
 const t=getCopy(locale);
 return <div className={"vv-cover "+(master?"vv-cover-static":"")}>
 <div className="vv-cover-copy">{!master&&<Monogram couple={couple}/>}<p className="vv-cover-title">{title||t.invitation}</p><h1 className="vv-couple-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1>{!master&&<time dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time>}</div>
 {master&&<EnvelopeArt className="vv-cover-preview-envelope"/>}
 {showPhoto&&safeUrl(heroSrc,true)&&<div className="vv-cover-user-photo"><FramedPhoto src={heroSrc!} alt={couple.bride.name+" & "+couple.groom.name}/></div>}
 <div className="vv-cover-invitation"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong>{onOpen&&<button type="button" className="vv-text-link" onClick={onOpen}>{locale==="id"?"Menuju hari bahagia":"Our celebration"} &darr;</button>}</div>
 </div>;
}
