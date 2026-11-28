import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { FramedPhoto, Songket, HeritageArt } from "../Ornaments";
import MusicPlayer from "../MusicPlayer";

export default function CoverSection({couple,weddingDate,title,guest,heroSrc="",musicTitle,locale="id",master=false,onOpen}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;musicTitle?:string;locale?:Locale;onOpen?:()=>void;master?:boolean}) {
  const t=getCopy(locale);
  return <div className={`sk-cover ${master?"sk-cover-static":""}`}>
    <HeritageArt className="sk-cover-setting"/>
    <div className="sk-cover-copy"><p className="sk-cover-title">{title||t.invitation}</p><h1 className="sk-couple-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><time dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time></div>
    {heroSrc&&<div className="sk-cover-arch"><FramedPhoto src={heroSrc} alt={locale==="id"?"Kedua mempelai":"The happy couple"} eager/></div>}
    <div className="sk-cover-invitation"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong>{onOpen&&<button type="button" className="sk-button sk-button-light" onClick={onOpen}>{locale==="id"?"Jelajahi undangan":"Explore the invitation"} <span aria-hidden="true">↓</span></button>}<MusicPlayer locale={locale} title={musicTitle||(locale==="id"?"Musik perayaan":"Celebration music")}/></div>
    <Songket className="sk-cover-songket"/>
  </div>;
}
