import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Bloom, Flourish, Monogram } from "../Ornaments";
import { AudioCard } from "../AudioProvider";
import Photo from "../Photo";

export default function CoverSection({couple,weddingDate,title,guest,heroSrc,music={src:"",file:""},locale="id",master=false}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;music?:InvitationConfig["music"];locale?:Locale;onOpen?:()=>void;master?:boolean}) {
  const t=getCopy(locale),photo=safeUrl(heroSrc,true);
  return <><div className={`ov-cover ${master?"ov-cover-static":""}`}><div className="ov-cover-copy"><Bloom className="ov-cover-branch"/><Monogram couple={couple}/><p className="ov-cover-title" data-ol-reveal="type">{title||t.invitation}</p><h1 className="ov-couple-names" data-ol-reveal="cover"><span>{couple.bride.name}</span><em>{locale==="id"?"dan":"and"}</em><span>{couple.groom.name}</span></h1><Flourish/><time dateTime={weddingDate||undefined} className="ov-cover-date" data-ol-reveal="type" data-ol-step="1">{formatDate(weddingDate,locale)}</time><div className="ov-guest" data-ol-reveal="type" data-ol-step="2"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong></div></div><div className={`ov-cover-image ${photo?"":"ov-cover-no-photo"}`}>{photo?<Photo src={photo} alt={locale==="id"?"Foto kedua mempelai":"The happy couple"} eager/>:<Bloom/>}<div className="ov-cover-player"><AudioCard music={music} locale={locale}/></div></div></div></>;
}
