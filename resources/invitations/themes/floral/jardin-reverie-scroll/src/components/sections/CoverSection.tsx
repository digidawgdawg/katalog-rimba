import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import Photo from '../Photo';
import {GardenEdges,jardinAsset} from '../GardenDecor';

export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true);
  return <div className="jr-cover-journey" data-jr-gate="true"><div className="jr-cover-pin" data-jr-gate-stage="true"><div className="jr-cover" data-has-photo={!!hero}>
    <div className="jr-cover-garden" data-jr-gate-world="true" aria-hidden="true"><img src={jardinAsset('jardin-garden-depth-v4.webp')} width="1000" height="1500" alt="" fetchPriority="high"/></div>
    <div className="jr-cover-foreground" data-jr-gate-front="true" aria-hidden="true">
    <GardenEdges composition="canopy"/>
    <GardenEdges composition="vine" side="right" butterfly="gold"/>
    <GardenEdges composition="meadow"/>
    </div>
    <div className="jr-cover-content" data-jr-gate-copy="true">
    <div className="jr-cover-heading" data-jr-reveal="signature">
      <p className="jr-kicker">{title||t.cover}</p>
      <h1 className="jr-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1>
      <p className="jr-date">{formatDate(weddingDate,locale)}</p>
    </div>
    {hero&&<figure className="jr-cover-portrait"><Photo src={hero} alt={couple.bride.name+' & '+couple.groom.name} priority motion="cover-photo"/></figure>}
    <div className="jr-cover-welcome"><p className="jr-guest"><small>{t.for}</small><strong>{guest||t.guest}</strong></p><p className="jr-scroll">{locale==='en'?'A story blooming, a day to remember':'Sebuah kisah tumbuh, satu hari dikenang'}</p></div>
    <p className="jr-garden-cue" aria-hidden="true">{locale==='en'?'Scroll into the garden ↓':'Gulir untuk memasuki taman ↓'}</p>
    </div>
    <div className="jr-cover-bridge" data-jr-gate-bridge="true" aria-hidden="true"/>
  </div></div></div>;
}
