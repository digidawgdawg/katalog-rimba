import {useEffect,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {Bow,Heading,Thread} from './Stationery';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';

function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="lv-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index}><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt><dd>{String(value).padStart(2,'0')}</dd></div>)}</dl>;
}
function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="lv-button" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="lv-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple;
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="lv-sheet lv-greeting"><Bow/><Heading>{c.greeting.heading}</Heading><p className="lv-prose" data-lv-reveal="type">{c.greeting.text}</p>{couple.quote&&<blockquote data-lv-reveal="type">{couple.quote}</blockquote>}<Thread/></div>;
  if(id==='couple')return <div className="lv-sheet lv-couple"><Heading>{t.couple}</Heading>{[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram);return <article className="lv-person" key={index}><div className="lv-person-photo" data-lv-reveal="photo"><Photo src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)}/></div><div data-lv-reveal="type"><h3>{person.fullName||person.name}</h3><p>{person.parents}</p>{ig&&<a className="lv-text-button" href={ig} target="_blank" rel="noopener noreferrer">@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}</div>{index===0&&<span className="lv-person-amp" aria-hidden="true">&amp;</span>}</article>;})}</div>;
  if(id==='lovestory')return <div className="lv-sheet lv-story"><Heading>{t.lovestory}</Heading>{c.loveStory.map((chapter,index)=><article key={index}>{safeUrl(chapter.image,true)&&<div className="lv-story-photo" data-lv-reveal="photo"><Photo src={chapter.image} alt={chapter.chapter}/></div>}<div className="lv-story-copy" data-lv-reveal="type">{chapter.year&&<p className="lv-kicker">{chapter.year}</p>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div></article>)}</div>;
  if(id==='akad'||id==='resepsi'){
    const event=c.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,couple);
    return <div className={`lv-sheet lv-event lv-event-${id}`}><Heading>{event.title||t[id]}</Heading><div className="lv-event-body" data-lv-reveal="type"><p className="lv-event-date">{formatDate(event.startISO||c.weddingDate,locale)}</p><p className="lv-event-time">{event.time}</p><h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}<div className="lv-actions">{maps&&<a className="lv-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}<span aria-hidden="true">↗</span></a>}{calendar&&<a className="lv-text-button" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div></div>{id==='akad'&&<Countdown date={c.weddingDate} locale={locale}/>}<Thread/></div>;
  }
  if(id==='dresscode')return <div className="lv-sheet lv-dresscode"><Bow/><Heading>{t.dresscode}</Heading><h3 data-lv-reveal="type">{c.dressCode.theme}</h3><p data-lv-reveal="type">{c.dressCode.description}</p><ul className="lv-swatches">{c.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex)).map((color,index)=><li key={index}><span style={{backgroundColor:color.hex}}/><small>{color.name}</small></li>)}</ul>{c.dressCode.avoid.length>0&&<p className="lv-note">{t.avoid}: {c.dressCode.avoid.join(', ')}</p>}</div>;
  if(id==='gallery')return <div className="lv-sheet lv-gallery"><Heading>{t.gallery}</Heading><PhotoLightbox photos={config.gallery} locale={locale} prefix="lv" showNavigation={false}/></div>;
  if(id==='video')return <div className="lv-sheet lv-video"><Heading>{t.video}</Heading><div data-lv-reveal="photo"><Film src={videoUrl} poster={c.gallery[0]?.src} locale={locale}/></div></div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="lv-sheet lv-gift"><Heading>{t.gift}</Heading>{mode==='catalog'&&<p className="lv-note">{t.demoGift}</p>}{c.bankAccounts.map((account,index)=><article className="lv-account" key={index}><h3>{account.bank}</h3><p className="lv-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}{c.giftShipping&&<article className="lv-shipping"><h3>{t.shipping}</h3><p>{c.giftShipping.recipient}</p><p className="lv-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p>{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></article>}<Thread/></div>;
  if(id==='rundown')return <div className="lv-sheet lv-rundown"><Heading>{t.rundown}</Heading>{(['akad','resepsi'] as const).map(group=>c.rundown[group].length>0&&<section key={group} className="lv-itinerary"><h3>{c.events[group].title||t[group]}</h3><ol>{c.rundown[group].map((item,index)=><li key={index} data-lv-reveal="type"><time>{item.time}</time><span>{item.title}</span></li>)}</ol></section>)}</div>;
  if(id==='turut')return <div className="lv-sheet lv-inviting"><Heading>{t.turut}</Heading>{c.turutMengundang.map((person,index)=><div data-lv-reveal="type" key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}<Thread/></div>;
  if(id==='closing'){
    const share=safeUrl(c.shareUrl),message=[c.shareMessage||`${couple.bride.name} & ${couple.groom.name}`,share].filter(Boolean).join('\n');
    return <div className="lv-sheet lv-closing">{c.gallery[0]&&<div className="lv-closing-photo" data-lv-reveal="photo"><Photo src={c.gallery[0].src} alt={c.gallery[0].alt}/><Bow/></div>}<Heading>{c.closing.heading}</Heading><p className="lv-prose" data-lv-reveal="type">{c.closing.text}</p><p className="lv-closing-names">{couple.bride.name} &amp; {couple.groom.name}</p>{c.closing.source&&<p className="lv-note">{c.closing.source}</p>}{share&&mode==='public'&&<a className="lv-text-button" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">{t.share}</a>}<footer className="lv-brand" aria-label="Rimba Digital"><RimbaLogo/></footer></div>;
  }
  return null;
}
