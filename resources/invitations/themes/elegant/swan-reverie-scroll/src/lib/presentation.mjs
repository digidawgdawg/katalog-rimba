export {safeUrl,instagramUrl,formatDate,calendarUrl,countdown,appearanceVariables,accentInk} from '../../../../../_shared/lib/invitation-presentation.mjs';
import {safeUrl} from '../../../../../_shared/lib/invitation-presentation.mjs';

export const sectionIds=['cover','greeting','couple','lovestory','akad','resepsi','dresscode','gallery','video','rsvp','gift','rundown','turut','closing'];
export function asset(name){return `${process.env.NEXT_PUBLIC_RENDERER_BASE||'/assets/renderers/swan-reverie-scroll'}/images/${name}.webp`;}

/** Keep the marked wedding day in Jakarta even when the guest is in another time zone. */
export function weddingWeek(value,locale='id'){
  const date=new Date(value);if(!Number.isFinite(date.valueOf()))return null;
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(date).map(part=>[part.type,part.value]));
  const wedding=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day));
  const offset=(new Date(wedding).getUTCDay()+6)%7,monday=wedding-offset*86400000,language=locale==='en'?'en-GB':'id-ID';
  return {month:new Intl.DateTimeFormat(language,{month:'long',year:'numeric',timeZone:'Asia/Jakarta'}).format(date),days:Array.from({length:7},(_,index)=>{
    const current=new Date(monday+index*86400000);
    return {iso:current.toISOString().slice(0,10),number:current.getUTCDate(),weekday:new Intl.DateTimeFormat(language,{weekday:'short',timeZone:'UTC'}).format(current),selected:current.valueOf()===wedding};
  })};
}

/** A complete calendar month, with the wedding day interpreted in Jakarta. */
export function weddingMonth(value,locale='id'){
  const week=weddingWeek(value,locale);if(!week)return null;
  const selected=week.days.find(day=>day.selected).iso,[year,month]=selected.split('-').map(Number);
  const start=Date.UTC(year,month-1,1),count=new Date(Date.UTC(year,month,0)).getUTCDate(),offset=(new Date(start).getUTCDay()+6)%7;
  return {month:week.month,weekdays:week.days.map(day=>day.weekday),days:Array.from({length:Math.ceil((offset+count)/7)*7},(_,index)=>{
    const number=index-offset+1;if(number<1||number>count)return null;
    const iso=`${year}-${String(month).padStart(2,'0')}-${String(number).padStart(2,'0')}`;
    return {number,iso,selected:iso===selected};
  })};
}

/** Rights are supplied by Laravel's order snapshot; caller section flags cannot grant them. */
export function visibleConfig(config){
  const premium=config.entitlements.story===true,custom=config.entitlements.customStyle===true;
  return {...config,loveStory:premium?config.loveStory:[],dressCode:premium?config.dressCode:{theme:'',description:'',colors:[],avoid:[]},
    rundown:custom?config.rundown:{akad:[],resepsi:[]},turutMengundang:custom?config.turutMengundang:[],
    giftShipping:config.entitlements.shipping===true?config.giftShipping:null};
}
export function visibleSections(config,videoUrl){
  const rights=config.entitlements,seen=new Set();
  return config.sections.order.filter(id=>{
    if(seen.has(id)||!sectionIds.includes(id)||config.sections.enabled[id]!==true)return false;
    seen.add(id);
    if(['lovestory','resepsi','dresscode'].includes(id)&&rights.story!==true)return false;
    if(['rundown','turut'].includes(id)&&rights.customStyle!==true)return false;
    if(id==='video'&&(rights.video!==true||!safeUrl(videoUrl,true)))return false;
    return true;
  });
}
