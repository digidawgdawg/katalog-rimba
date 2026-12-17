export {safeUrl,instagramUrl,formatDate,calendarUrl,countdown,appearanceVariables,accentInk} from '../../../../../_shared/lib/invitation-presentation.mjs';
import {safeUrl} from '../../../../../_shared/lib/invitation-presentation.mjs';

export const sectionIds=['cover','greeting','couple','akad','resepsi','dresscode','rundown','gallery','lovestory','video','rsvp','gift','turut','closing'];
export function asset(name){return `${process.env.NEXT_PUBLIC_RENDERER_BASE||'/assets/renderers/timeless-romance'}/images/${name}.webp`;}
export const roman=index=>['I','II','III','IV','V','VI','VII','VIII','IX','X'][index]??String(index+1);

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
