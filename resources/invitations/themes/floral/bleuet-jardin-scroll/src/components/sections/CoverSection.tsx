import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Botanical} from '../Stationery';
export default function CoverSection({couple,weddingDate,title,guest='',locale='id'}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale}){
 const t=getCopy(locale);
 return <div className="bj-cover"><Botanical position="top"/><div className="bj-cover-heading" data-bj-reveal="type"><p className="bj-kicker">{title||t.cover}</p><h1 className="bj-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><p className="bj-date">{formatDate(weddingDate,locale)}</p></div><div className="bj-cover-welcome"><p className="bj-guest"><small>{t.for}</small><strong>{guest||t.guest}</strong></p><p className="bj-scroll">{locale==='en'?'Scroll into our story':'Gulir menuju kisah kami'}<span aria-hidden="true">&#8595;</span></p></div><Botanical position="bottom"/></div>;
}
