import {useEffect,useState} from 'react';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import WeddingCalendar from './WeddingCalendar';
import {GuestIcon,Heading,Divider,GiftIcon} from './Stationery';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import GallerySection from './sections/GallerySection';

function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="co-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index}><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt><dd>{String(value).padStart(2,'0')}</dd></div>)}</dl>;
}
function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="co-button" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="co-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
function GuestDetails({config,locale}:{config:InvitationConfig;locale:Locale}){
  const en=locale==='en',info=config.entitlements.customStyle?config.guestInfo:null;
  const rows=([['transport',info?.transport],['accommodation',info?.accommodation],['note',info?.note]] as const).filter(([,value])=>typeof value==='string'&&value.trim());
  if(!rows.length)return null;
  return <aside className="co-sheet co-guest-details"><Heading>{en?'Before the celebration':'Sebelum Hari Bahagia'}</Heading>{rows.map(([kind,text])=><details className="co-guest-detail" key={kind}><summary><GuestIcon kind={kind}/><span>{kind==='transport'?(en?'Transport':'Transportasi'):kind==='accommodation'?(en?'Accommodation':'Penginapan'):(en?'A little note':'Catatan dari kami')}</span></summary><p>{text}</p></details>)}</aside>;
}
export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple;
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="co-sheet co-greeting"><Heading>{c.greeting.heading}</Heading><p className="co-prose" data-co-reveal="type">{c.greeting.text}</p>{couple.quote&&<blockquote data-co-reveal="type">{couple.quote}</blockquote>}<Divider/></div>;
  if(id==='couple')return <div className="co-sheet co-couple"><Heading>{t.couple}</Heading>{[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram);return <article className="co-person" key={index}><div className="co-person-photo"><Photo src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} motion="portrait"/></div><div><h3 data-co-reveal="portrait-name">{person.fullName||person.name}</h3><p data-co-reveal="type">{person.parents}</p>{ig&&<a className="co-text-button" href={ig} target="_blank" rel="noopener noreferrer">@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}</div>{index===0&&<span className="co-person-amp" aria-hidden="true">&amp;</span>}</article>;})}</div>;
  if(id==='lovestory')return <div className="co-sheet co-story"><Heading>{t.lovestory}</Heading>{c.loveStory.map((chapter,index)=><article key={index}>{safeUrl(chapter.image,true)&&<div className="co-story-photo"><Photo src={chapter.image} alt={chapter.chapter} motion="story-photo"/></div>}<div className="co-story-copy" data-co-reveal="chapter">{chapter.year&&<p className="co-kicker">{chapter.year}</p>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div></article>)}</div>;
  if(id==='akad'||id==='resepsi'){
    const event=c.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,couple);
    return <div className={`co-sheet co-event co-event-${id}`}><Heading>{event.title||t[id]}</Heading>{id==='akad'&&<WeddingCalendar date={event.startISO||c.weddingDate} locale={locale} timeZone={c.timeZone}/>}<p className="co-event-date" data-co-reveal="type">{formatDate(event.startISO||c.weddingDate,locale)}</p><p className="co-event-time">{event.time}</p><div className="co-location">{safeUrl(c.sectionPhotos?.event?.[0]?.src,true)&&<figure className="co-location-photo"><Photo src={c.sectionPhotos?.event?.[0]?.src} alt={event.venue} motion="photo"/></figure>}<div className="co-location-card"><h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}<div className="co-actions">{maps&&<a className="co-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}<span aria-hidden="true">&#8599;</span></a>}{calendar&&<a className="co-text-button" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div></div></div><Divider/></div>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='gallery')return <GallerySection photos={config.gallery} locale={locale}/>;
  if(id==='video')return <div className="co-sheet co-video"><Heading>{t.video}</Heading><div><Film src={videoUrl} poster={c.gallery[0]?.src} locale={locale}/></div></div>;
  if(id==='rsvp')return <><GuestDetails config={config} locale={locale}/><RSVPSection locale={locale} mode={mode} guest={guest} deadline={config.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/></>;
  if(id==='gift')return <div className="co-sheet co-gift"><GiftIcon/><Heading>{t.gift}</Heading>{mode==='catalog'&&<p className="co-note">{t.demoGift}</p>}{c.bankAccounts.map((account,index)=><article className="co-account" key={index}><h3>{account.bank}</h3><p className="co-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}{c.giftShipping&&<article className="co-shipping"><h3>{t.shipping}</h3><p>{c.giftShipping.recipient}</p><p className="co-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p>{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></article>}<Divider/></div>;
  if(id==='rundown')return <div className="co-sheet co-rundown"><Heading>{t.rundown}</Heading>{(['akad','resepsi'] as const).map(group=>c.rundown[group].length>0&&<section key={group} className="co-itinerary"><h3>{c.events[group].title||t[group]}</h3><ol className="co-timeline">{c.rundown[group].map((item,index)=><li key={index} data-co-reveal="program"><time>{item.time}</time><span>{item.title}</span></li>)}</ol></section>)}</div>;
  if(id==='turut')return <div className="co-sheet co-inviting"><Heading>{t.turut}</Heading>{c.turutMengundang.map((person,index)=><div data-co-reveal="type" key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}<Divider/></div>;
  if(id==='closing'){
    const share=safeUrl(c.shareUrl),message=[c.shareMessage||`${couple.bride.name} & ${couple.groom.name}`,share].filter(Boolean).join('\n');
    return <div className="co-sheet co-closing"><div className="co-finale-countdown"><p className="co-kicker">{locale==='en'?'Counting down to our day':'Menuju hari bahagia'}</p><Countdown date={c.weddingDate} locale={locale}/></div><Heading>{c.closing.heading}</Heading><p className="co-prose" data-co-reveal="type">{c.closing.text}</p>{c.gallery[0]&&<div className="co-closing-photo"><Photo src={c.gallery[0].src} alt={c.gallery[0].alt} motion="photo"/></div>}<p className="co-closing-names">{couple.bride.name} &amp; {couple.groom.name}</p>{c.closing.source&&<p className="co-note">{c.closing.source}</p>}{share&&mode==='public'&&<a className="co-text-button" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">{t.share}</a>}<Divider/><footer className="co-brand" aria-label="Rimba Digital"><RimbaLogo/></footer></div>;
  }
  return null;
}
