import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Butterfly,Crest,MirrorPhoto,Ornament,Plant,adorn,reveal} from '../Stationery';

/** The cover's staged entrance: painted garden, then the mirror, the copy, and ornaments 240ms apart. */
export const COVER_STAGES={background:0,frame:400,crest:700,copy:1000,ornaments:1300,step:240} as const;
const at=(index:number)=>COVER_STAGES.ornaments+index*COVER_STAGES.step;

/**
 * The page under the opening curtain: a misty garden painting settles, the gilt mirror rises with the
 * couple inside, the crest and the cream name plaque follow, then bluebells, hydrangea, roses, willow
 * and the blush bow bloom round the mirror one after another before the butterflies arrive.
 */
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true);
  return <div className="cf-cover" data-has-photo={!!hero}>
    <span className="cf-cover-bg" {...reveal('settle',COVER_STAGES.background)}/>
    <Ornament name="cf-willow" className="cf-cover-willow cf-cover-willow-left" eager motion={adorn('fall',at(0))}/>
    <Ornament name="cf-willow" className="cf-cover-willow cf-cover-willow-right" eager motion={adorn('fall',at(1))}/>
    <Crest first={couple.bride.name} second={couple.groom.name} className="cf-cover-crest" motion={reveal('fall',COVER_STAGES.crest)}/>
    <p className="cf-eyebrow cf-cover-title" {...reveal('rise',COVER_STAGES.crest)}>{title||t.cover}</p>
    <div className="cf-cover-stage">
      <MirrorPhoto src={hero} alt={`${couple.bride.name} & ${couple.groom.name}`} fallback={couple.bride.name.slice(0,1)} priority motion={reveal('rise',COVER_STAGES.frame)}/>
      <Plant name="cf-bluebell" className="cf-cover-bluebell" eager lean="left" origin="30% 100%" motion={adorn('left',at(2))}/>
      <Plant name="cf-hydrangea" className="cf-cover-hydrangea" eager lean="right" beat={1} origin="40% 100%" motion={adorn('right',at(3))}/>
      <Plant name="cf-climbing-rose" className="cf-cover-climber" eager lean="soft" beat={2} origin="20% 100%" motion={adorn('bloom',at(4))}/>
      <Plant name="cf-peony-rose" className="cf-cover-peony" eager lean="soft" beat={3} origin="60% 100%" motion={adorn('bloom',at(5))}/>
      <Ornament name="cf-ribbon-bow" className="cf-cover-bow" eager motion={adorn('fall',at(6))}/>
      <Butterfly tone="pink" className="cf-cover-butterfly-1" eager motion={adorn('fall',at(7))}/>
      <Butterfly tone="lilac" className="cf-cover-butterfly-2" eager motion={adorn('fall',at(8))}/>
    </div>
    <div className="cf-plaque" {...reveal('rise',COVER_STAGES.copy)}>
      <h1 className="cf-script cf-names"><span>{couple.bride.name}</span><span className="cf-amp">&amp;</span><span>{couple.groom.name}</span></h1>
      <p className="cf-date">{formatDate(weddingDate,locale)}</p>
      {couple.hashtag&&<p className="cf-hashtag">{couple.hashtag}</p>}
      {guest&&<p className="cf-guest"><small>{t.for}</small><strong>{guest}</strong></p>}
    </div>
  </div>;
}
