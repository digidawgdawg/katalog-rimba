import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Botanical,PortraitFrame} from '../Stationery';
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true);
  return <div className="pa-cover" data-has-photo={!!hero}>
    {!hero&&<Botanical position="top"/>}
    <div className="pa-cover-heading" data-pa-reveal="type">
      <p className="pa-kicker">{title||t.cover}</p>
      <h1 className="pa-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1>
      <p className="pa-date">{formatDate(weddingDate,locale)}</p>
    </div>
    {hero&&<figure className="pa-cover-image" data-pa-reveal="photo"><PortraitFrame src={hero} alt={couple.bride.name+' & '+couple.groom.name} priority/></figure>}
    <div className="pa-cover-welcome">
      <p className="pa-guest"><small>{t.for}</small><strong>{guest||t.guest}</strong></p>
      <p className="pa-scroll">{locale==='en'?'Scroll into our story':'Gulir menuju kisah kami'}<span aria-hidden="true">&#8595;</span></p>
    </div>
  </div>;
}
