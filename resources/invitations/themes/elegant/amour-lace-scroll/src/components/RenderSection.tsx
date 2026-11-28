import {useEffect,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {asset,calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {Lace,RibbonSwatch,Heading,Thread,AgendaLine} from './Stationery';
import WeddingWeek from './WeddingWeek';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';

function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="al-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index}><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt><dd>{String(value).padStart(2,'0')}</dd></div>)}</dl>;
}
function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="al-button" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="al-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple;
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="al-sheet al-greeting"><Lace position="bottom"/><Heading>{c.greeting.heading}</Heading><p className="al-prose" data-al-reveal="type">{c.greeting.text}</p>{couple.quote&&<blockquote data-al-reveal="type">{couple.quote}</blockquote>}<Thread draw/></div>;
  if(id==='couple')return <div className="al-sheet al-couple"><Heading>{t.couple}</Heading>{[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram);return <article className="al-person" key={index}><div className="al-person-photo" data-al-reveal="photo"><Photo src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)}/></div><div data-al-reveal="type"><h3>{person.fullName||person.name}</h3><p>{person.parents}</p>{ig&&<a className="al-text-button" href={ig} target="_blank" rel="noopener noreferrer">@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}</div>{index===0&&<span className="al-person-amp" aria-hidden="true">&amp;</span>}</article>;})}</div>;
  if(id==='lovestory')return <div className="al-sheet al-story"><Heading>{t.lovestory}</Heading>{c.loveStory.map((chapter,index)=><article key={index}>{safeUrl(chapter.image,true)&&<div className="al-story-photo" data-al-reveal="photo"><Photo src={chapter.image} alt={chapter.chapter}/></div>}<div className="al-story-copy" data-al-reveal="type">{chapter.year&&<p className="al-kicker">{chapter.year}</p>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div></article>)}</div>;
  if(id==='akad'||id==='resepsi'){
    const event=c.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,couple);
    return <div className={`al-sheet al-event al-event-${id}`}><Heading>{event.title||t[id]}</Heading>{id==='akad'&&<WeddingWeek date={c.weddingDate} locale={locale}/>}<div className="al-event-body" data-al-reveal="type"><p className="al-event-date">{formatDate(event.startISO||c.weddingDate,locale)}</p><p className="al-event-time">{event.time}</p>{id==='akad'&&<img className="al-estate" src={asset('amour-estate-v1')} width="1400" height="900" alt="" aria-hidden="true" loading="lazy" decoding="async"/>}<h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}<div className="al-actions">{maps&&<a className="al-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}<span aria-hidden="true">↗</span></a>}{calendar&&<a className="al-text-button" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div></div>{id==='akad'&&<Countdown date={c.weddingDate} locale={locale}/>}<Thread draw/></div>;
  }
  if(id==='dresscode')return <div className="al-sheet al-dresscode"><Lace position="bottom"/><Heading>{t.dresscode}</Heading><h3 data-al-reveal="type">{c.dressCode.theme}</h3><p data-al-reveal="type">{c.dressCode.description}</p><ul className="al-swatches">{c.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex)).map((color,index)=><li key={index}><RibbonSwatch color={color.hex}/><small>{color.name}</small></li>)}</ul>{c.dressCode.avoid.length>0&&<p className="al-note">{t.avoid}: {c.dressCode.avoid.join(', ')}</p>}</div>;
  if(id==='gallery')return <div className="al-sheet al-gallery"><Heading>{t.gallery}</Heading><PhotoLightbox photos={config.gallery} locale={locale} prefix="lv" showNavigation={false}/></div>;
  if(id==='video')return <div className="al-sheet al-video"><Heading>{t.video}</Heading><div data-al-reveal="photo"><Film src={videoUrl} poster={c.gallery[0]?.src} locale={locale}/></div></div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={config.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="al-sheet al-gift"><Heading>{t.gift}</Heading>{mode==='catalog'&&<p className="al-note">{t.demoGift}</p>}{c.bankAccounts.map((account,index)=><article className="al-account" key={index}><h3>{account.bank}</h3><p className="al-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}{c.giftShipping&&<article className="al-shipping"><h3>{t.shipping}</h3><p>{c.giftShipping.recipient}</p><p className="al-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p>{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></article>}<Thread draw/></div>;
  if(id==='rundown')return <div className="al-sheet al-rundown"><Heading>{t.rundown}</Heading>{(['akad','resepsi'] as const).map(group=>c.rundown[group].length>0&&<section key={group} className="al-itinerary"><h3>{c.events[group].title||t[group]}</h3><div className="al-agenda-track"><AgendaLine rows={c.rundown[group].length}/><ol className="al-winding-agenda">{c.rundown[group].map((item,index)=><li key={index} data-al-reveal="type"><time>{item.time}</time><span>{item.title}</span></li>)}</ol></div></section>)}</div>;
  if(id==='turut')return <div className="al-sheet al-inviting"><Heading>{t.turut}</Heading>{c.turutMengundang.map((person,index)=><div data-al-reveal="type" key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}<Thread draw/></div>;
  if(id==='closing'){
    const share=safeUrl(c.shareUrl),message=[c.shareMessage||`${couple.bride.name} & ${couple.groom.name}`,share].filter(Boolean).join('\n');
    return <div className="al-sheet al-closing"><Lace/><Heading>{c.closing.heading}</Heading><p className="al-prose" data-al-reveal="type">{c.closing.text}</p>{c.gallery[0]&&<div className="al-closing-photo" data-al-reveal="photo"><Photo src={c.gallery[0].src} alt={c.gallery[0].alt}/></div>}<p className="al-closing-names">{couple.bride.name} &amp; {couple.groom.name}</p>{c.closing.source&&<p className="al-note">{c.closing.source}</p>}{share&&mode==='public'&&<a className="al-text-button" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">{t.share}</a>}<footer className="al-brand" aria-label="Rimba Digital"><RimbaLogo/></footer></div>;
  }
  return null;
}
