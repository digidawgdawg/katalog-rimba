import type {InvitationConfig,Locale} from '../../lib/config-types';
import {instagramUrl} from '../../lib/presentation.mjs';
import {SectionHeading,HeartLine,FramedPhoto} from '../Ornaments';
export default function CoupleSection({couple,locale}:{couple:InvitationConfig['couple'];locale:Locale}){
 return <div className="cr-section-inner cr-couple"><SectionHeading title={locale==='id'?'Dua hati, satu cerita':'Two hearts, one story'}/><div className="cr-people">{[couple.bride,couple.groom].map((person,index)=><article key={index}>
  <div className="cr-person-photo"><FramedPhoto src={person.photo} alt={person.fullName||person.name}/></div><p>{locale==='id'?(index===0?'Mempelai wanita':'Mempelai pria'):(index===0?'The bride':'The groom')}</p><h3>{person.fullName||person.name}</h3>{person.parents&&<p className="cr-parents">{person.parents}</p>}{instagramUrl(person.instagram)&&<a className="cr-text-link" href={instagramUrl(person.instagram)!} target="_blank" rel="noopener noreferrer">@{person.instagram.replace(/^@/,'').replace(/^https?:\/\/(?:www\.)?instagram\.com\//i,'').split(/[/?#]/)[0]}</a>}{index===0&&<HeartLine/>}
 </article>)}</div></div>;
}
