import type {InvitationConfig,Locale,Mode} from '../../lib/config-types';
import {formatDate,safeUrl,asset} from '../../lib/presentation.mjs';
import {HeartLine,Record} from '../Ornaments';
import Photo from '../Photo';

export default function CoverSection({couple,weddingDate,title,heroSrc,brideSrc,groomSrc,guest,locale='id',mode='catalog',master=false}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;heroSrc?:string;brideSrc?:string;groomSrc?:string;guest?:string;locale?:Locale;mode?:Mode;master?:boolean}){
 const en=locale==='en',demo=master||mode==='catalog';
 const bride=demo?asset('images/rouge-bride-v1.webp'):safeUrl(brideSrc,true),groom=demo?asset('images/rouge-groom-v1.webp'):safeUrl(groomSrc,true);
 return <div className={'cr-cover'+(master?' cr-cover-static':'')}>
  <p className="cr-cover-title">{title||(en?'Our wedding invitation':'Undangan pernikahan kami')}</p>
  <h1><span>{couple.bride.name}</span><em>&amp;</em><span>{couple.groom.name}</span></h1>
  <time dateTime={weddingDate||undefined}>{formatDate(weddingDate,locale)}</time>
  <div className="cr-cover-art"><HeartLine/><Record/>{bride||groom?<>
   {groom&&<Photo className="cr-cover-groom" src={groom} alt={demo?'':couple.groom.name} eager fallback={couple.groom.name}/>}
   {bride&&<Photo className="cr-cover-bride" src={bride} alt={demo?'':couple.bride.name} eager fallback={couple.bride.name}/>}
  </>:safeUrl(heroSrc,true)?<div className="cr-cover-photo"><Photo src={heroSrc!} alt={couple.bride.name+' & '+couple.groom.name} eager/></div>:<div className="cr-cover-monogram" aria-hidden="true">{couple.bride.name.slice(0,1)}<em>&amp;</em>{couple.groom.name.slice(0,1)}</div>}</div>
  {guest&&<p className="cr-cover-guest">{en?'With love, to':'Dengan hangat, untuk'}<strong>{guest}</strong></p>}
  {demo&&<p className="cr-demo-label">{en?'A fictional celebration, made for you to explore.':'Cerita ilustratif, untuk Anda jelajahi.'}</p>}
 </div>;
}
