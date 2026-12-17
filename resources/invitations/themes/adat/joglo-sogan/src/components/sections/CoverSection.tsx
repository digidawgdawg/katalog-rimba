import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { art, Divider, Surya } from "../Ornaments";
import MusicPlayer from "../MusicPlayer";
import HeritageScene from "../HeritageScene";

export default function CoverSection({couple,weddingDate,title,guest,musicTitle,locale="id",master=false,onOpen}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;musicTitle?:string;locale?:Locale;onOpen?:()=>void;master?:boolean}) {
  const t=getCopy(locale);
  return <div className={`jg-cover ${master?"jg-cover-static":""}`}>
    <HeritageScene eager/>
    {/* The carved gateway the reader has just walked through from the opening; it fades away slowly. */}
    {!master&&<span className="jg-cover-gate" aria-hidden="true"><img src={art("gapura.webp")} width="1000" height="2000" alt="" decoding="async"/></span>}
    <div className="jg-cover-copy"><Surya className="jg-cover-surya"/><p className="jg-cover-title" data-jg-reveal="up" data-jg-delay="200">{title||t.invitation}</p><h1 className="jg-couple-names" data-jg-reveal="zoom" data-jg-delay="0"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><Divider className="jg-cover-divider" reveal="down" delay={100}/><time dateTime={weddingDate||undefined} data-jg-reveal="down" data-jg-delay="300">{formatDate(weddingDate,locale)}</time></div>
    <div className="jg-cover-invitation"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong>{onOpen&&<button type="button" className="jg-button" onClick={onOpen}>{locale==="id"?"Telusuri kisah kami":"Explore our story"} <span aria-hidden="true">↓</span></button>}<MusicPlayer locale={locale} title={musicTitle||(locale==="id"?"Musik perayaan":"Celebration music")}/></div>
  </div>;
}
