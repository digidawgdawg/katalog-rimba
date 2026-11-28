import type { InvitationConfig, Locale } from "../../lib/config-types";
import { asset, formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { BotanicalSprig, IndigoFrame } from "../Ornaments";
import MusicPlayer from "../MusicPlayer";

export default function CoverSection({couple,weddingDate,title,guest,musicTitle,locale="id",master=false,onOpen}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;musicTitle?:string;locale?:Locale;onOpen?:()=>void;master?:boolean}) {
  const t=getCopy(locale);
  return <div className={`sp-cover ${master?"sp-cover-static":""}`}>
    <img className="sp-cover-landscape" src={asset("images/pasundan-lake.webp")} width="1024" height="1536" alt="" aria-hidden="true" fetchPriority="high"/>
    <div className="sp-cover-copy"><p className="sp-cover-title">{title||t.invitation}</p><h1 className="sp-couple-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><time dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time></div>
    <IndigoFrame/>
    <BotanicalSprig className="sp-cover-sprig sp-cover-sprig-left"/><BotanicalSprig className="sp-cover-sprig sp-cover-sprig-right"/>
    <div className="sp-cover-invitation"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong>{onOpen&&<button type="button" className="sp-button" onClick={onOpen}>{locale==="id"?"Telusuri kisah kami":"Explore our story"} <span aria-hidden="true">↓</span></button>}<MusicPlayer locale={locale} title={musicTitle||(locale==="id"?"Musik perayaan":"Celebration music")}/></div>
  </div>;
}
