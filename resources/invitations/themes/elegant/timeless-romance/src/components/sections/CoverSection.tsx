import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {ArchPhoto,Candles,Chandelier,Drapes,Monogram,Rose,aos} from '../Stationery';

/**
 * The stage behind the top cover, after the reference: velvet drapes part from the corners, the
 * chandelier swings down, the monogram drops in, and the couple rise in the carved arch between ivory
 * roses and a lit candelabra; the names zoom in last.
 */
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true),names=couple.bride.name+' & '+couple.groom.name;
  return <div className="tr-cover" data-has-photo={!!hero}>
    <Drapes eager delay={300}/>
    <Chandelier eager delay={1300}/>
    <Monogram couple={couple}/>
    <div className="tr-cover-stage">
      {hero&&<ArchPhoto src={hero} alt={names} priority fallback={couple.bride.name.slice(0,1)} motion={aos('zoom-in-up',1900,400)}/>}
      <Rose side="left" tone="maroon" eager delay={1500}/>
      <Rose side="right" eager className="tr-cover-ivory" delay={2100}/>
      <Candles className="tr-cover-candles" motion={aos('zoom-in-left',2500,1900)} smoke/>
    </div>
    <div className="tr-cover-copy">
      <p className="tr-eyebrow" {...aos('fade-down',2400,900)}>{title||t.cover}</p>
      <h1 className="tr-script tr-names" {...aos('zoom-in',2400,1100)}><span>{couple.bride.name} &amp;</span><span>{couple.groom.name}</span></h1>
      <p className="tr-date" {...aos('fade-up',2400,1300)}>{formatDate(weddingDate,locale)}</p>
      {guest&&<p className="tr-guest" {...aos('fade-up',2400,1500)}><small>{t.for}</small><strong>{guest}</strong></p>}
    </div>
  </div>;
}
