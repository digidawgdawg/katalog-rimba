import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import Photo from '../Photo';
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true),date=formatDate(weddingDate,locale);
  return <div className="mm-cover" data-has-photo={!!hero}><div className="mm-stamp-bar" aria-hidden="true"><span>{locale==='en'?'LOVE':'CINTA'}</span><span>OUR STORY</span><span>{date}</span></div><div className="mm-cover-paper"><p className="mm-kicker" data-mm-reveal="type">{title||t.cover}</p><h1 className="mm-names" data-mm-reveal="type"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><p className="mm-date">{date}</p></div>{hero&&<figure className="mm-cover-image" data-mm-reveal="photo"><Photo src={hero} alt={couple.bride.name+' & '+couple.groom.name} priority/><span className="mm-postmark" aria-hidden="true"><i>{couple.bride.name.slice(0,1)} / {couple.groom.name.slice(0,1)}</i><small>TOGETHER, ALWAYS</small></span></figure>}<div className="mm-cover-welcome"><p className="mm-guest"><small>{t.for}</small><strong>{guest||t.guest}</strong></p><p className="mm-scroll">{locale==='en'?'Scroll into our story':'Gulir menuju kisah kami'}<span aria-hidden="true">&#8595;</span></p></div></div>;
}
