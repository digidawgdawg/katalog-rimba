import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Bloom, Flourish, Monogram } from "../Ornaments";
import Photo from "../Photo";

export default function CoverSection({couple,weddingDate,title,guest,heroSrc,locale="id",master=false}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;heroSrc?:string;locale?:Locale;onOpen?:()=>void;master?:boolean}) {
  const t=getCopy(locale),photo=safeUrl(heroSrc,true);
  return <>{master&&<div className="sg-cover-preview-header" aria-hidden="true"><Monogram couple={couple}/></div>}<div className={`sg-cover ${master?"sg-cover-static":""}`}><div className="sg-cover-copy"><Bloom className="sg-cover-crown"/>{couple.quote&&<blockquote>{couple.quote}</blockquote>}<h1 className="sg-cover-heading"><span className="sg-visually-hidden">{title||t.invitation}: {couple.bride.name} & {couple.groom.name}</span><Monogram couple={couple}/></h1><p className="sg-cover-title">{title||t.invitation}</p><time className="sg-cover-date" dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time><Flourish/></div><div className={`sg-cover-image ${photo?"":"sg-cover-no-photo"}`}>{photo?<Photo src={photo} alt={locale==="id"?"Foto kedua mempelai":"The happy couple"} eager/>:<Bloom/>}</div><div className="sg-cover-invitation"><p className="sg-cover-names">{couple.bride.name} <em>&</em> {couple.groom.name}</p><div className="sg-guest"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong></div></div></div></>;
}
