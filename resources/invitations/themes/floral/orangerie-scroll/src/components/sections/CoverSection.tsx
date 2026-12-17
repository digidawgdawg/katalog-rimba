import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Butterfly,Ornament,Plant,Portrait,adorn,reveal} from '../Stationery';

/** The cover's staged entrance: words first, the capsule portrait, then flowers 200ms apart. */
export const COVER_STAGES={title:0,names:200,frame:400,details:700,ornaments:1000,step:200} as const;
const at=(index:number)=>COVER_STAGES.ornaments+index*COVER_STAGES.step;

/**
 * The first page under the lifted opening: over the fixed orangery painting the eyebrow drifts down,
 * the names open, and the couple's photograph rises in a tall olive-ruled capsule. Then a cluster of
 * dahlias settles at the capsule's foot, flowering stems grow up both sides and two butterflies arrive.
 */
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true);
  return <div className="or-cover" data-has-photo={!!hero}>
    <p className="or-eyebrow or-cover-title" {...reveal('fall',COVER_STAGES.title)}>{title||t.cover}</p>
    <h1 className="or-script or-names" {...reveal('zoom',COVER_STAGES.names)}><span>{couple.bride.name}</span><span className="or-amp">&amp;</span><span>{couple.groom.name}</span></h1>
    {couple.hashtag&&<p className="or-hashtag" {...reveal('rise',COVER_STAGES.names)}>{couple.hashtag}</p>}
    <div className="or-cover-stage">
      <Plant name="or-stem-crown" className="or-cover-stem or-cover-stem-left" eager origin="0% 100%" motion={adorn('from-bottom-left',at(1))}/>
      <Plant name="or-stem-crown" className="or-cover-stem or-cover-stem-right" eager mirror beat={2} origin="100% 100%" motion={adorn('from-bottom-right',at(2))}/>
      <Portrait shape="capsule" src={hero} alt={`${couple.bride.name} & ${couple.groom.name}`} fallback={couple.bride.name.slice(0,1)} priority motion={reveal('rise',COVER_STAGES.frame)}/>
      <Ornament name="or-cover-cluster" className="or-cover-cluster" eager motion={adorn('zoom',at(0))}/>
      <Butterfly tone="pink" className="or-cover-butterfly-1" eager motion={adorn('fade',at(3))}/>
      <Butterfly tone="blue" className="or-cover-butterfly-2" eager motion={adorn('fade',at(4))}/>
    </div>
    <div className="or-cover-details" {...reveal('rise',COVER_STAGES.details)}>
      <p className="or-date">{formatDate(weddingDate,locale)}</p>
      {guest&&<p className="or-guest"><small>{t.for}</small><strong>{guest}</strong></p>}
    </div>
  </div>;
}
