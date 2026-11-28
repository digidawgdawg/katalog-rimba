import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import Photo from '../Photo';
import VillaArt from '../VillaArt';
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc,premium=false}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string;premium?:boolean}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true);
  return <div className="vs-cover" data-has-photo={!!hero}>{hero&&<div className="vs-cover-portrait"><figure className="vs-cover-image" data-vs-reveal="photo"><Photo src={hero} alt={couple.bride.name+' & '+couple.groom.name} priority/></figure>{premium&&<VillaArt kind="olive" className="vs-cover-olive" eager/>}</div>}<div className="vs-cover-paper">{!hero&&premium&&<VillaArt kind="villa" className="vs-cover-cameo" eager/>}<p className="vs-kicker" data-vs-reveal="type">{title||t.cover}</p><h1 className="vs-names" data-vs-reveal="type"><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1><p className="vs-date" data-vs-reveal="type">{formatDate(weddingDate,locale)}</p><p className="vs-guest"><small>{t.for}</small><strong>{guest||t.guest}</strong></p><p className="vs-scroll">{locale==='en'?'Scroll into our story':'Gulir menuju kisah kami'}<span aria-hidden="true">&#8595;</span></p></div></div>;
}
