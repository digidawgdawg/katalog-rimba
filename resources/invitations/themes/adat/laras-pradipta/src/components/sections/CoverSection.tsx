import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Batik } from "../Ornaments";
import MusicPlayer from "../MusicPlayer";
import HeritageScene from "../HeritageScene";

export default function CoverSection({couple,weddingDate,title,guest,musicTitle,locale="id",master=false,onOpen}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;musicTitle?:string;locale?:Locale;onOpen?:()=>void;master?:boolean}) {
  const t=getCopy(locale);
  return <div className={`lp-cover ${master?"lp-cover-static":""}`}>
    <HeritageScene eager/>
    <div className="lp-cover-copy"><Batik className="lp-cover-batik"/><p className="lp-cover-title">{title||t.invitation}</p><h1 className="lp-couple-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><time dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time></div>
    <div className="lp-cover-invitation"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong>{onOpen&&<button type="button" className="lp-button" onClick={onOpen}>{locale==="id"?"Telusuri kisah kami":"Explore our story"} <span aria-hidden="true">↓</span></button>}<MusicPlayer locale={locale} title={musicTitle||(locale==="id"?"Musik perayaan":"Celebration music")}/></div>
  </div>;
}
