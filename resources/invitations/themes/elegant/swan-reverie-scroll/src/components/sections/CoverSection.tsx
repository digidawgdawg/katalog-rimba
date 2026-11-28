import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import Photo from '../Photo';
import SwanScene from '../SwanScene';
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale);
  return <div className="sr-sheet sr-cover"><SwanScene/><div className="sr-cover-heading"><p className="sr-kicker" data-sr-reveal="type">{title||t.cover}</p><h1 className="sr-names" data-sr-reveal="type"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1>{heroSrc&&<figure className="sr-cover-portrait" data-sr-reveal="photo"><Photo src={heroSrc} alt={couple.bride.name+' & '+couple.groom.name}/></figure>}<p className="sr-date" data-sr-reveal="type">{formatDate(weddingDate,locale)}</p><p className="sr-guest" data-sr-reveal="type"><small>{t.for}</small><strong>{guest||t.guest}</strong></p></div><p className="sr-scroll">{locale==='en'?'Scroll into our story':'Gulir menuju kisah kami'}<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="m5 7 4 4 4-4" stroke="currentColor" strokeWidth="1"/></svg></p></div>;
}
