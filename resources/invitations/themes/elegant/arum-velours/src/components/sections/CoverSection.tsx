import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { ArchFrame, Corner, FloralCluster } from "../Ornaments";
import MusicPlayer from "../MusicPlayer";
import Photo from "../Photo";

/** A gold arch framing the couple on the stage's laid paper (the static catalog cover brings its own corners); their names sit on the photograph,
 *  a rose cluster gathers at the arch's foot. Without a photo the arch holds a quiet sage wash. */
export default function CoverSection({couple,weddingDate,title,guest,heroSrc,musicTitle,locale="id",master=false,onOpen}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;musicTitle?:string;locale?:Locale;onOpen?:()=>void;master?:boolean}) {
  const t=getCopy(locale),hero=safeUrl(heroSrc,true);
  return <div className={`ar-cover ${master?"ar-cover-static":""} ${hero?"ar-cover-has-photo":""}`}>
    {master&&<><Corner position="tl" eager className="ar-cover-corner ar-cover-corner-tl"/><Corner position="br" eager className="ar-cover-corner ar-cover-corner-br"/></>}
    <p className="ar-cover-title" data-ar-reveal="fade-down" data-ar-delay="300">{title||t.invitation}</p>
    <ArchFrame className="ar-cover-arch" eager reveal="zoom-out" delay={0}>
      {hero?<Photo src={hero} alt="" eager/>:null}
      <span className="ar-cover-scrim" aria-hidden="true"/>
      <div className="ar-cover-copy">
        <h1 className="ar-couple-names" data-ar-reveal="zoom-in" data-ar-delay="700"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1>
        <time dateTime={weddingDate||undefined} data-ar-reveal="fade-up" data-ar-delay="1100">{formatDate(weddingDate,locale)}</time>
      </div>
    </ArchFrame>
    <FloralCluster className="ar-cover-cluster" eager reveal="zoom-in-up" delay={900}/>
    <div className="ar-cover-invitation" data-ar-reveal="fade-up" data-ar-delay="1700"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong>{onOpen&&<button type="button" className="ar-button" onClick={onOpen}>{locale==="id"?"Buka kisah kami":"Open our story"} <span aria-hidden="true">↓</span></button>}<MusicPlayer locale={locale} title={musicTitle||(locale==="id"?"Musik perayaan":"Celebration music")}/></div>
  </div>;
}
