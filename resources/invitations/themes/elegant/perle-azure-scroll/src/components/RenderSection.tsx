import {useEffect,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {asset,calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import WeddingCalendar from './WeddingCalendar';
import {Botanical,GuestIcon,Heading,PearlDivider,PortraitFrame} from './Stationery';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import RundownSection from './sections/RundownSection';

function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="pa-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index}><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt><dd>{String(value).padStart(2,'0')}</dd></div>)}</dl>;
}
function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="pa-button" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="pa-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
function GuestDetails({config,locale}:{config:InvitationConfig;locale:Locale}){
  const en=locale==='en',info=config.entitlements.customStyle?config.guestInfo:null;
  const rows=([['transport',info?.transport],['accommodation',info?.accommodation],['note',info?.note]] as const).filter(([,value])=>typeof value==='string'&&value.trim());
  if(!rows.length)return null;
  return <aside className="pa-sheet pa-guest-details"><Heading>{en?'Before the celebration':'Sebelum Hari Bahagia'}</Heading>{rows.map(([kind,text])=><details className="pa-guest-detail" key={kind}><summary><GuestIcon kind={kind}/><span>{kind==='transport'?(en?'Transport':'Transportasi'):kind==='accommodation'?(en?'Accommodation':'Penginapan'):(en?'A little note':'Catatan dari kami')}</span></summary><p>{text}</p></details>)}</aside>;
}
export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,animated=true}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;animated?:boolean}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple;
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="pa-sheet pa-greeting"><Botanical position="bottom"/><Heading>{c.greeting.heading}</Heading><p className="pa-prose" data-pa-reveal="type">{c.greeting.text}</p>{couple.quote&&<blockquote data-pa-reveal="type">{couple.quote}</blockquote>}<PearlDivider/></div>;
  if(id==='couple')return <div className="pa-sheet pa-couple"><Heading>{t.couple}</Heading>{[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram);return <article className="pa-person" key={index}><div className="pa-person-photo" data-pa-reveal="photo"><PortraitFrame src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)}/></div><div data-pa-reveal="type"><h3>{person.fullName||person.name}</h3><p>{person.parents}</p>{ig&&<a className="pa-text-button" href={ig} target="_blank" rel="noopener noreferrer">@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}</div>{index===0&&<span className="pa-person-amp" aria-hidden="true">&amp;</span>}</article>;})}</div>;
  if(id==='lovestory')return <div className="pa-sheet pa-story"><Heading>{t.lovestory}</Heading>{c.loveStory.map((chapter,index)=><article key={index}>{safeUrl(chapter.image,true)&&<div className="pa-story-photo" data-pa-reveal="photo"><Photo src={chapter.image} alt={chapter.chapter}/></div>}<div className="pa-story-copy" data-pa-reveal="type">{chapter.year&&<p className="pa-kicker">{chapter.year}</p>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div></article>)}</div>;
  if(id==='akad'||id==='resepsi'){
    const event=c.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,couple);
    return <div className={`pa-sheet pa-event pa-event-${id}`}><Heading>{event.title||t[id]}</Heading>{id==='akad'&&<WeddingCalendar date={event.startISO||c.weddingDate} locale={locale} timeZone={c.timeZone}/>}<p className="pa-event-date" data-pa-reveal="type">{formatDate(event.startISO||c.weddingDate,locale)}</p><p className="pa-event-time">{event.time}</p><div className="pa-location"><img className="pa-location-photo" data-pa-reveal="photo" src={asset('perle-venue-v1')} width="900" height="1125" alt="" aria-hidden="true" loading="lazy" decoding="async"/><div className="pa-location-card"><h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}<div className="pa-actions">{maps&&<a className="pa-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}<span aria-hidden="true">&#8599;</span></a>}{calendar&&<a className="pa-text-button" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div></div></div>{id==='akad'&&<Countdown date={c.weddingDate} locale={locale}/>}<PearlDivider/></div>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='gallery')return <div className="pa-sheet pa-gallery"><Heading>{t.gallery}</Heading><PhotoLightbox photos={config.gallery} locale={locale} prefix="mm" showNavigation={false}/></div>;
  if(id==='video')return <div className="pa-sheet pa-video"><Heading>{t.video}</Heading><div><Film src={videoUrl} poster={c.gallery[0]?.src} locale={locale}/></div></div>;
  if(id==='rsvp')return <><GuestDetails config={config} locale={locale}/><RSVPSection locale={locale} mode={mode} guest={guest} deadline={config.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/></>;
  if(id==='gift')return <div className="pa-sheet pa-gift"><Botanical position="top"/><Heading>{t.gift}</Heading>{mode==='catalog'&&<p className="pa-note">{t.demoGift}</p>}{c.bankAccounts.map((account,index)=><article className="pa-account" key={index}><h3>{account.bank}</h3><p className="pa-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}{c.giftShipping&&<article className="pa-shipping"><h3>{t.shipping}</h3><p>{c.giftShipping.recipient}</p><p className="pa-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p>{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></article>}<PearlDivider/></div>;
  if(id==='rundown')return <RundownSection config={c} locale={locale} animated={animated}/>;
  if(id==='turut')return <div className="pa-sheet pa-inviting"><Heading>{t.turut}</Heading>{c.turutMengundang.map((person,index)=><div data-pa-reveal="type" key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}<PearlDivider/></div>;
  if(id==='closing'){
    const share=safeUrl(c.shareUrl),message=[c.shareMessage||`${couple.bride.name} & ${couple.groom.name}`,share].filter(Boolean).join('\n');
    return <div className="pa-sheet pa-closing"><Botanical/><Heading>{c.closing.heading}</Heading><p className="pa-prose" data-pa-reveal="type">{c.closing.text}</p>{c.gallery[0]&&<div className="pa-closing-photo" data-pa-reveal="photo"><Photo src={c.gallery[0].src} alt={c.gallery[0].alt}/></div>}<p className="pa-closing-names">{couple.bride.name} &amp; {couple.groom.name}</p>{c.closing.source&&<p className="pa-note">{c.closing.source}</p>}{share&&mode==='public'&&<a className="pa-text-button" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">{t.share}</a>}<PearlDivider/><footer className="pa-brand" aria-label="Rimba Digital"><RimbaLogo/></footer></div>;
  }
  return null;
}
