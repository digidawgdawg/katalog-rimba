import type { InvitationConfig } from "../../lib/config-types";
import { formatDate } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import { asset } from "../Decor";

export default function CoverSection({couple,weddingDate,title,locale="id"}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;master?:boolean;locale?:"id"|"en"}){
  return <div className="ml-cover ml-section" data-surface="paper">
    <img className="ml-cover-art" src={asset("melayu-garden-v3")} alt="" aria-hidden="true" fetchPriority="high" decoding="async"/>
    <div className="ml-cover-copy"><p className="ml-eyebrow" data-ml-reveal="copy">{title||"Undangan Pernikahan"}</p>
      <h1 data-ml-reveal="heading"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1>
      <time data-ml-reveal="copy">{formatDate(weddingDate,locale)}</time><p className="ml-cover-hashtag" data-ml-reveal="copy">{couple.hashtag}</p>
    </div>
  </div>;
}
