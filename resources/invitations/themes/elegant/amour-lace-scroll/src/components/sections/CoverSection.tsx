import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import Photo from '../Photo';
import {Lace,Thread,Rule} from '../Stationery';
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale);
  return <div className="al-sheet al-cover"><Lace/><h1 className="al-names" data-al-reveal="type"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><Rule className="al-cover-divider"/><p className="al-kicker" data-al-reveal="type">{title||t.cover}</p><div className="al-cover-photo" data-al-reveal="photo"><Photo src={heroSrc??couple.bride.photo} alt={`${couple.bride.name} & ${couple.groom.name}`} priority/></div><p className="al-kicker al-day-label">{locale==='en'?'Our wedding day':'Hari pernikahan kami'}</p><p className="al-date" data-al-reveal="type">{formatDate(weddingDate,locale)}</p><Thread draw/><p className="al-guest" data-al-reveal="type"><small>{t.for}</small><strong>{guest||t.guest}</strong></p></div>;
}
