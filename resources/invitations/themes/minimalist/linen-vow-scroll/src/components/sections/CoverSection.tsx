import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import Photo from '../Photo';
import {Bow,Thread} from '../Stationery';
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),src=heroSrc??couple.bride.photo;
  return <div className="lv-sheet lv-cover"><p className="lv-kicker" data-lv-reveal="type">{title||t.cover}</p><h1 className="lv-names" data-lv-reveal="type"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><p className="lv-date" data-lv-reveal="type">{formatDate(weddingDate,locale)}</p><div className="lv-cover-photo" data-lv-reveal="photo"><Photo src={src} alt={`${couple.bride.name} & ${couple.groom.name}`} priority/><Bow/></div><p className="lv-guest" data-lv-reveal="type"><small>{t.for}</small><strong>{guest||t.guest}</strong></p><Thread/></div>;
}
