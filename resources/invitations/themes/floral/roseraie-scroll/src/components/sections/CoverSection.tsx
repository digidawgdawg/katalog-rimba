import type { InvitationConfig, Locale } from "../../lib/config-types";
import { asset, formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import {Monogram} from "../Ornaments";
import {AtelierBloom as Bloom,RosePlanting,RoseStem} from "../RoseraieArt";
import Photo from "../Photo";

export default function CoverSection({couple,weddingDate,title,guest,heroSrc,locale="id",master=false,demo=false,playbackKey=0}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;locale?:Locale;onOpen?:()=>void;master?:boolean;demo?:boolean;playbackKey?:number}) {
  const t=getCopy(locale),portrait=safeUrl(heroSrc,true);
  return <>{master&&<div className="rs-cover-preview-header" aria-hidden="true"><Monogram couple={couple}/></div>}
    <div className="rs-cover" data-rs-botanical-scene>
      <div className="rs-cover-art" aria-hidden="true"><img src={asset("images/rose-garden.webp")} alt="" width={1024} height={1536} loading="eager" decoding="async" fetchPriority="high" onError={event=>{event.currentTarget.hidden=true;}}/></div>
      <div className="rs-hero-stems" aria-hidden="true"><RoseStem kind="rose" className="rs-hero-rose" eager/><RoseStem kind="amaranthus" className="rs-hero-trail" eager/></div>
      <div className="rs-cover-copy" key={playbackKey}>
        <p className="rs-cover-title">{title||t.invitation}</p>
        {portrait&&<div className="rs-cover-portrait"><Photo src={portrait} eager alt={`${t.photo} ${couple.bride.name} & ${couple.groom.name}`}/><Bloom className="rs-cover-bloom"/></div>}
        <h1><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1>
        <time dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time>
        <div className="rs-guest"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong></div>
        <p className="rs-scroll-cue">{t.scrollHint}<span aria-hidden="true">↓</span></p>
        {demo&&<p className="rs-cover-demo">{t.demo}</p>}
      </div>
      <RosePlanting className="rs-cover-planting"/>
    </div>
  </>;
}
