import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import Photo from '../Photo';

export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true);
  return <div className="co-cover" data-has-photo={!!hero}>
    {hero&&<figure className="co-cover-image"><Photo src={hero} alt={couple.bride.name+' & '+couple.groom.name} priority motion="cover-photo"/></figure>}
    <div className="co-cover-heading" data-co-reveal="signature">
      <p className="co-kicker">{title||t.cover}</p>
      <h1 className="co-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1>
      <p className="co-date">{formatDate(weddingDate,locale)}</p>
    </div>
    <div className="co-cover-welcome"><p className="co-guest"><small>{t.for}</small><strong>{guest||t.guest}</strong></p><p className="co-scroll">{locale==='en'?'Scroll into our story':'Gulir menuju kisah kami'}<span aria-hidden="true">&#8595;</span></p></div>
  </div>;
}
