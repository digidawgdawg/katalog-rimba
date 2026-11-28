import type { InvitationConfig, Locale } from "../../lib/config-types";
import { asset, formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Flourish } from "../Ornaments";

export default function CoverSection({couple,weddingDate,title,guest,locale="id"}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;locale?:Locale;onOpen?:()=>void;master?:boolean}){
  const t=getCopy(locale);
  return <><div className="iv-cover"><div className="iv-cover-copy"><p className="iv-cover-title" data-ib-reveal="type">{title||t.invitation}</p><h1 className="iv-couple-names" data-ib-reveal="cover"><span>{couple.bride.name}</span><em>&</em><span>{couple.groom.name}</span></h1><time className="iv-cover-date" data-ib-reveal="type" data-ib-step="1">{formatDate(weddingDate,locale)}</time><Flourish/><div className="iv-guest" data-ib-reveal="type" data-ib-step="2"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong></div></div><div className="iv-cover-image" data-ib-reveal="photo"><img src={asset("images/ivory-vase.webp")} width={960} height={1200} alt="" aria-hidden="true" loading="eager" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/></div></div></>;
}
