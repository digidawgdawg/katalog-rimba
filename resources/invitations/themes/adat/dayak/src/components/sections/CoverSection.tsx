import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Art, SceneEdges } from "../Ornaments";
import Photo from "../Photo";
import {CarvedCorners,WeaveBand} from "../DayakCraft";

export default function CoverSection({couple,weddingDate,title,guest,heroSrc,locale="id",onOpen,master=false}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;locale?:Locale;onOpen?:()=>void;master?:boolean}){
  const t=getCopy(locale),photo=safeUrl(heroSrc??"",true);
  const longNames=Math.max(Array.from(couple.groom.name).length,Array.from(couple.bride.name).length)>18;
  return <section className="dy-cover">
    <Art file="dayak-opening-v2.webp" className="dy-cover-scenery" eager/>
    <SceneEdges eager foliage={false}/>
    <p className="dy-cover-title" data-dy-reveal="heading">{title||t.invitation}</p>
    {photo&&<div className="dy-cover-frame" data-dy-reveal="photo">
      <div className="dy-cover-photo"><Photo src={photo} alt={locale==="id"?"Foto kedua mempelai":"The happy couple"} eager/></div>
      <CarvedCorners/>
      <Art file="dayak-portrait-spray-v2.webp" className="dy-cover-carving" eager/>
    </div>}
    <div className={`dy-cover-copy ${longNames?"dy-cover-extended":""}`} data-dy-reveal="heading">
      <h1>{couple.groom.name}<span>&amp; {couple.bride.name}</span></h1>
      <time dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time>
    </div>
    <div className="dy-cover-guest" data-dy-reveal="copy"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong></div>
    <WeaveBand className="dy-cover-band"/>
    {!master&&<button className="dy-button dy-cover-open" type="button" onClick={onOpen}>{locale==="id"?"Lihat undangan":"Explore the invitation"}<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><path d="M12 4v16m-6-6 6 6 6-6"/></svg></button>}
  </section>;
}
