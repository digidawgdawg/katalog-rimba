import {useEffect,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {asset,calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {LakeDecor,RibbonSwatch,Heading,SwanDivider,lakeBackdrop} from './Stationery';
import WeddingCalendar from './WeddingCalendar';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import RundownSection from './sections/RundownSection';

function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="sr-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index}><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt><dd>{String(value).padStart(2,'0')}</dd></div>)}</dl>;
}
function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="sr-button" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="sr-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple;
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="sr-sheet sr-greeting"><LakeDecor kind="bough" side="left"/><LakeDecor kind="lilies" side="right"/><Heading>{c.greeting.heading}</Heading><p className="sr-prose" data-sr-reveal="type">{c.greeting.text}</p>{couple.quote&&<blockquote data-sr-reveal="type">{couple.quote}</blockquote>}<SwanDivider/></div>;
  if(id==='couple')return <div className="sr-sheet sr-couple"><Heading>{t.couple}</Heading>{[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram);return <article className="sr-person" key={index}><div className="sr-person-photo" data-sr-reveal="photo"><img className="sr-oval-frame" src={asset('swan-frame-v1')} alt="" aria-hidden="true" loading="lazy"/><Photo src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)}/></div><div data-sr-reveal="type"><h3>{person.fullName||person.name}</h3><p>{person.parents}</p>{ig&&<a className="sr-text-button" href={ig} target="_blank" rel="noopener noreferrer">@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}</div>{index===0&&<span className="sr-person-amp" aria-hidden="true">&amp;</span>}</article>;})}<LakeDecor kind="lilies" side="left"/></div>;
  if(id==='lovestory')return <div className="sr-sheet sr-story"><LakeDecor kind="bough" side="right"/><Heading>{t.lovestory}</Heading>{c.loveStory.map((chapter,index)=><article key={index}>{safeUrl(chapter.image,true)&&<div className="sr-story-photo" data-sr-reveal="photo"><Photo src={chapter.image} alt={chapter.chapter}/></div>}<div className="sr-story-copy" data-sr-reveal="type">{chapter.year&&<p className="sr-kicker">{chapter.year}</p>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div></article>)}</div>;
  if(id==='akad'||id==='resepsi'){
    const event=c.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,couple);
    return <div className={`sr-sheet sr-event sr-event-${id}`} style={id==='resepsi'?lakeBackdrop('refresh/swan-lake-v2'):undefined}><Heading>{event.title||t[id]}</Heading>{id==='akad'&&<WeddingCalendar date={c.weddingDate} locale={locale}/>}<div className="sr-event-body" data-sr-reveal="type"><p className="sr-event-date">{formatDate(event.startISO||c.weddingDate,locale)}</p><p className="sr-event-time">{event.time}</p>{id==='akad'&&<img className="sr-estate" src={asset('swan-lake-v1')} width="1024" height="1536" alt="" aria-hidden="true" loading="lazy" decoding="async"/>}<h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}<div className="sr-actions">{maps&&<a className="sr-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}<span aria-hidden="true">↗</span></a>}{calendar&&<a className="sr-text-button" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div></div>{id==='akad'&&<Countdown date={c.weddingDate} locale={locale}/>}{id==='akad'?<SwanDivider/>:<LakeDecor kind="swans"/>}</div>;
  }
  if(id==='dresscode')return <div className="sr-sheet sr-dresscode"><LakeDecor kind="bough" side="right"/><Heading>{t.dresscode}</Heading><h3 data-sr-reveal="type">{c.dressCode.theme}</h3><p data-sr-reveal="type">{c.dressCode.description}</p><svg className="sr-dress-illustration" viewBox="0 0 240 160" fill="none" aria-hidden="true"><path d="m66 17-16 26 9 27-27 78h89L94 70l9-27-16-26-10 11Z" fill={c.dressCode.colors[0]?.hex||'#626B42'} stroke="currentColor"/><path d="m159 17-25 14 11 47-1 69h22l6-51 6 51h22l-1-69 11-47-25-14-13 17Z" fill={c.dressCode.colors[2]?.hex||'#77636D'} stroke="currentColor"/><path d="m76 28 2 40m94-34v53m-13-70 13 17 13-17" stroke="#F4F1E8" strokeWidth="1.4"/></svg><ul className="sr-swatches">{c.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex)).map((color,index)=><li key={index}><RibbonSwatch color={color.hex}/><small>{color.name}</small></li>)}</ul>{c.dressCode.avoid.length>0&&<p className="sr-note">{t.avoid}: {c.dressCode.avoid.join(', ')}</p>}</div>;
  if(id==='gallery')return <div className="sr-sheet sr-gallery"><Heading>{t.gallery}</Heading><PhotoLightbox photos={config.gallery} locale={locale} prefix="sr" showNavigation={false}/></div>;
  if(id==='video')return <div className="sr-sheet sr-video"><Heading>{t.video}</Heading><div><Film src={videoUrl} poster={c.gallery[0]?.src} locale={locale}/></div></div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={config.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="sr-sheet sr-gift"><Heading>{t.gift}</Heading>{mode==='catalog'&&<p className="sr-note">{t.demoGift}</p>}{c.bankAccounts.map((account,index)=><article className="sr-account" key={index}><h3>{account.bank}</h3><p className="sr-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}{c.giftShipping&&<article className="sr-shipping"><h3>{t.shipping}</h3><p>{c.giftShipping.recipient}</p><p className="sr-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p>{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></article>}<LakeDecor kind="lilies" side="right"/></div>;
  if(id==='rundown')return <RundownSection config={c} locale={locale}/>;
  if(id==='turut')return <div className="sr-sheet sr-inviting"><Heading>{t.turut}</Heading>{c.turutMengundang.map((person,index)=><div data-sr-reveal="type" key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}<LakeDecor kind="swans"/></div>;
  if(id==='closing'){
    return <div className="sr-sheet sr-closing" style={lakeBackdrop('swan-gate-v1')}><span className="sr-closing-gate" aria-hidden="true"/><Heading>{c.closing.heading}</Heading><p className="sr-prose" data-sr-reveal="type">{c.closing.text}</p>{c.gallery[0]&&<div className="sr-closing-photo" data-sr-reveal="photo"><Photo src={c.gallery[0].src} alt={c.gallery[0].alt}/></div>}<p className="sr-closing-names">{couple.bride.name} &amp; {couple.groom.name}</p>{c.closing.source&&<p className="sr-note">{c.closing.source}</p>}<footer className="sr-brand" aria-label="Rimba Digital"><RimbaLogo/></footer></div>;
  }
  return null;
}
