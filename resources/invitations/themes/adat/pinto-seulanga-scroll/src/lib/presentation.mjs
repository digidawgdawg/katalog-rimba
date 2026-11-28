export {safeUrl,instagramUrl,formatDate,calendarUrl,countdown,appearanceVariables,accentInk} from '../../../../../_shared/lib/invitation-presentation.mjs';
import {safeUrl} from '../../../../../_shared/lib/invitation-presentation.mjs';

export function asset(name){return (process.env.NEXT_PUBLIC_RENDERER_BASE||'/assets/renderers/pinto-seulanga-scroll')+'/images/'+name+'.webp';}

export const sectionIds=['cover','greeting','couple','lovestory','akad','resepsi','dresscode','gallery','video','rsvp','gift','rundown','turut','closing'];

/** Render a whole month in the invitation's time zone, independent of the guest's device. */
export function weddingMonth(value,locale='id',timeZone='Asia/Jakarta'){
  const date=new Date(value);if(!Number.isFinite(date.valueOf()))return null;
  try{
    const language=locale==='en'?'en-GB':'id-ID';
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(date).map(part=>[part.type,part.value]));
    const year=Number(parts.year),month=Number(parts.month),selected=Number(parts.day),first=new Date(Date.UTC(year,month-1,1));
    const offset=(first.getUTCDay()+6)%7,count=new Date(Date.UTC(year,month,0)).getUTCDate();
    return {month:new Intl.DateTimeFormat(language,{month:'long',year:'numeric',timeZone}).format(date),weekdays:Array.from({length:7},(_,i)=>new Intl.DateTimeFormat(language,{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2026,0,5+i)))),days:Array.from({length:Math.ceil((offset+count)/7)*7},(_,index)=>{
      const number=index-offset+1;if(number<1||number>count)return null;
      return {number,iso:`${year}-${String(month).padStart(2,'0')}-${String(number).padStart(2,'0')}`,selected:number===selected};
    })};
  }catch{return null;}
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
