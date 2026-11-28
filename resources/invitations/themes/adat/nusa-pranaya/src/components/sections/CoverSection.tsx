import type { InvitationConfig, Locale } from "../../lib/config-types";
import { asset, formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Batik, Floral } from "../Ornaments";
import Photo from "../Photo";
import MusicPlayer from "../MusicPlayer";

export default function CoverSection({couple,weddingDate,title,guest,heroSrc="",musicTitle,locale="id",master=false,onOpen}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;musicTitle?:string;locale?:Locale;onOpen?:()=>void;master?:boolean}) {
  const t=getCopy(locale);
  return <div className={`np-cover ${master?"np-cover-static":""}`}>
    <Batik className="np-cover-weave"/>
    <div className="np-cover-photo"><Photo src={heroSrc||asset("images/forest-light.webp")} alt={locale==="id"?"Potret perayaan kami":"Our celebration portrait"} eager/></div>
    <div className="np-cover-copy"><p className="np-cover-title">{title||t.invitation}</p><h1 className="np-couple-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><time dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time></div>
    <Floral className="np-cover-floral"/>
    <div className="np-cover-invitation"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong>{onOpen&&<button type="button" className="np-button" onClick={onOpen}>{locale==="id"?"Telusuri kisah kami":"Explore our story"} <span aria-hidden="true">↓</span></button>}<MusicPlayer locale={locale} title={musicTitle||(locale==="id"?"Musik perayaan":"Celebration music")}/></div>
  </div>;
}
