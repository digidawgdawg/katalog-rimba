import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { ImperialArt, Seal, Monogram, FramedPhoto } from "../Ornaments";

export default function CoverSection({couple,weddingDate,title,guest,heroSrc,locale="id",master=false}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;locale?:Locale;onOpen?:()=>void;master?:boolean}) {
  const t=getCopy(locale),photo=safeUrl(heroSrc,true);
  return <>{master&&<div className="lx-cover-preview-header" aria-hidden="true"><Monogram couple={couple}/></div>}<div className={`lx-cover ${master?"lx-cover-static":""}`}>
    <div className="lx-cover-copy"><ImperialArt kind="canopy" className="lx-cover-canopy"/><Seal/><p className="lx-cover-title">{title||t.invitation}</p><h1 className="lx-couple-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><time className="lx-cover-date" dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time></div>
    <div className={`lx-cover-image ${photo?"":"lx-cover-no-photo"}`}>{photo?<FramedPhoto src={photo} alt={locale==="id"?"Foto kedua mempelai":"The happy couple"} eager/>:<Seal/>}</div>
    <div className="lx-cover-invitation"><div className="lx-guest"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong></div></div>
  </div></>;
}
