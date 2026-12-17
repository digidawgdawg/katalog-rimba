import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Vines,reveal} from '../Stationery';

/**
 * The reference's cover timing: the photograph settles from 120% over 2s while the eyebrow drops in,
 * then names, date and guest rise 100ms apart; the vines unroll from the top corners afterwards.
 */
export const COVER_STAGES={photo:0,title:0,names:100,date:200,guest:300,vines:900} as const;

/**
 * The first page under the lifted opening: the couple's photograph fills the screen under a soft dark
 * veil; "Wedding Invitation" in wide-tracked capitals, the names in white script, the date tracked
 * beneath, and the guest's name. Without a usable photo the page falls back to deep sage.
 */
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true);
  return <div className="sv-cover" data-has-photo={!!hero}>
    <div className="sv-cover-photo" {...reveal('zoom-out',COVER_STAGES.photo)}>{hero?<img src={hero} alt={`${couple.bride.name} & ${couple.groom.name}`} fetchPriority="high" decoding="async"/>:<span className="sv-photo-fallback" role="img" aria-label={`${couple.bride.name} & ${couple.groom.name}`}>{couple.bride.name.slice(0,1)}</span>}</div>
    <Vines at={COVER_STAGES.vines} eager/>
    <div className="sv-cover-copy">
      <p className="sv-tracked sv-cover-title" {...reveal('fall',COVER_STAGES.title)}>{title||t.cover}</p>
      <h1 className="sv-script sv-names" {...reveal('rise',COVER_STAGES.names)}><span>{couple.bride.name}</span> <span className="sv-amp">&amp;</span> <span>{couple.groom.name}</span></h1>
      <p className="sv-tracked sv-cover-date" {...reveal('rise',COVER_STAGES.date)}>{formatDate(weddingDate,locale)}</p>
      {guest&&<p className="sv-guest" {...reveal('rise',COVER_STAGES.guest)}><small>{t.for}</small><strong>{guest}</strong></p>}
    </div>
  </div>;
}
