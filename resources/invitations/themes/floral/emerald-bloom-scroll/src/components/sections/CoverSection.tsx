import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { ImperialArt, Monogram } from "../Ornaments";
import Photo from "../Photo";
export default function CoverSection({couple,weddingDate,title,guest,heroSrc,locale="id",master=false}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;locale?:Locale;onOpen?:()=>void;master?:boolean}) {
 const t=getCopy(locale),photo=safeUrl(heroSrc,true);
 return <div className={`eb-cover ${master?"eb-cover-static":""}`}>
  <div className="eb-cover-image">{photo?<Photo src={photo} alt={locale==="id"?"Foto kedua mempelai":"The happy couple"} eager/>:<div className="eb-cover-empty"><Monogram couple={couple}/></div>}</div>
  <div className="eb-cover-copy"><p className="eb-cover-title">{title||t.invitation}</p><time dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time><h1 className="eb-couple-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1></div>
  <ImperialArt kind="canopy" className="eb-cover-bouquet"/>
  <div className="eb-cover-invitation"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong></div>
 </div>;
}
