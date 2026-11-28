import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {PortraitFrame,Flowers} from '../Stationery';
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
 const t=getCopy(locale),hero=safeUrl(heroSrc,true);
 return <div className="ps-cover" data-has-photo={!!hero}><div className="ps-cover-heading" data-ps-reveal="type"><p className="ps-kicker">{title||t.cover}</p><h1 className="ps-names"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><p className="ps-date">{formatDate(weddingDate,locale)}</p></div>{hero&&<figure className="ps-cover-image" data-ps-reveal="photo"><PortraitFrame src={hero} alt={couple.bride.name+' & '+couple.groom.name} priority/></figure>}<div className="ps-cover-welcome"><p className="ps-guest"><small>{t.for}</small><strong>{guest||t.guest}</strong></p><p className="ps-scroll">{locale==='en'?'Scroll into our story':'Gulir menuju kisah kami'}<span aria-hidden="true">&#8595;</span></p></div><Flowers position="top"/><Flowers/></div>;
}
