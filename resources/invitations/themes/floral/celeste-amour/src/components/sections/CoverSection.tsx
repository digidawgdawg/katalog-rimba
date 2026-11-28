import type { InvitationConfig } from "../../lib/config-types";
import { asset, formatDate, safeUrl } from "../../lib/presentation.mjs";
import { Cherub, Flourish, Monogram } from "../Ornaments";
import BotanicalArt, { Butterfly } from "../BotanicalArt";

export default function CoverSection({couple,weddingDate,title,heroSrc,locale="id"}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;heroSrc?:string;locale?:"id"|"en"}){
  const photo=safeUrl(heroSrc,true);
  return <div className={`ca-hero ${photo?"":"ca-hero-empty"}`} data-motion-authored>
    <div className="ca-hero-scenery" aria-hidden="true"><img src={asset("images/refresh-v2/garden.webp")} width={1024} height={1536} alt="" fetchPriority="high" decoding="async"/></div>
    <BotanicalArt className="ca-hero-flowers ca-hero-flowers-left"/><BotanicalArt className="ca-hero-flowers ca-hero-flowers-right"/>
    <Butterfly className="ca-hero-butterfly"/>
    <div className="ca-hero-copy"><Monogram couple={couple}/><p className="ca-cover-title">{title||(locale==="en"?"Wedding invitation":"Undangan Pernikahan")}</p>
      {photo&&<figure className="ca-cover-photo"><img src={photo} alt={locale==="en"?"The happy couple":"Kedua mempelai"} width={1024} height={1536} fetchPriority="high" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/></figure>}
      <h1><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><Flourish/><time dateTime={weddingDate}>{formatDate(weddingDate,locale)}</time>
    </div><div className="ca-hero-cherub"><Cherub/></div>
  </div>;
}
