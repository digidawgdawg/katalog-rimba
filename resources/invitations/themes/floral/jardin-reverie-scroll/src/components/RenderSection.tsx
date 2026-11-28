import {useEffect,useState} from 'react';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {GardenEdges} from './GardenDecor';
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
  return values&&<dl className="jr-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index}><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt><dd>{String(value).padStart(2,'0')}</dd></div>)}</dl>;
}
function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="jr-button" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="jr-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
function GuestDetails({config,locale}:{config:InvitationConfig;locale:Locale}){
  const en=locale==='en',info=config.entitlements.customStyle?config.guestInfo:null;
  const rows=([['transport',info?.transport],['accommodation',info?.accommodation],['note',info?.note]] as const).filter(([,value])=>typeof value==='string'&&value.trim());
  if(!rows.length)return null;
  return <aside className="jr-sheet jr-guest-details"><Heading>{en?'Before the celebration':'Sebelum Hari Bahagia'}</Heading>{rows.map(([kind,text])=><details className="jr-guest-detail" key={kind}><summary><GuestIcon kind={kind}/><span>{kind==='transport'?(en?'Transport':'Transportasi'):kind==='accommodation'?(en?'Accommodation':'Penginapan'):(en?'A little note':'Catatan dari kami')}</span></summary><p>{text}</p></details>)}</aside>;
}
export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple;
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="jr-sheet jr-greeting"><Heading>{c.greeting.heading}</Heading><p className="jr-prose" data-jr-reveal="type">{c.greeting.text}</p>{couple.quote&&<blockquote data-jr-reveal="type">{couple.quote}</blockquote>}<Divider/></div>;
  if(id==='couple')return <div className="jr-sheet jr-couple"><Heading>{t.couple}</Heading>{[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram);return <article className="jr-person" key={index}><div className="jr-portrait-garden"><GardenEdges composition="portrait" side={index===0?'left':'right'} butterfly={index===0?true:false}/><div className="jr-person-photo"><Photo src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} motion="portrait"/></div></div><div className="jr-person-copy"><h3 data-jr-reveal="portrait-name">{person.fullName||person.name}</h3><p data-jr-reveal="type">{person.parents}</p>{ig&&<a className="jr-text-button" href={ig} target="_blank" rel="noopener noreferrer">@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}</div>{index===0&&<span className="jr-person-amp" aria-hidden="true">&amp;</span>}</article>;})}</div>;
  if(id==='lovestory')return <div className="jr-sheet jr-story"><Heading>{t.lovestory}</Heading>{c.loveStory.map((chapter,index)=><article key={index}><GardenEdges composition={index%2?'rose':'sprig'} side={index%2?'left':'right'} butterfly={index===1?'profile':false}/>{safeUrl(chapter.image,true)&&<div className="jr-story-photo"><Photo src={chapter.image} alt={chapter.chapter} motion="story-photo"/></div>}<div className="jr-story-copy">{chapter.year&&<p className="jr-kicker">{chapter.year}</p>}<h3 data-jr-reveal="chapter">{chapter.chapter}</h3><p data-jr-reveal="type">{chapter.description}</p></div></article>)}</div>;
  if(id==='akad'||id==='resepsi'){
    const event=c.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,couple);
    return <div className={`jr-sheet jr-event jr-event-${id}`}><Heading>{event.title||t[id]}</Heading>{id==='akad'&&<WeddingCalendar date={event.startISO||c.weddingDate} locale={locale} timeZone={c.timeZone}/>}<p className="jr-event-date" data-jr-reveal="type">{formatDate(event.startISO||c.weddingDate,locale)}</p><p className="jr-event-time">{event.time}</p><div className="jr-location">{safeUrl(c.sectionPhotos?.event?.[0]?.src,true)&&<figure className="jr-location-photo"><Photo src={c.sectionPhotos?.event?.[0]?.src} alt={event.venue} motion="photo"/></figure>}<div className="jr-location-card"><h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}<div className="jr-actions">{maps&&<a className="jr-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}<span aria-hidden="true">&#8599;</span></a>}{calendar&&<a className="jr-text-button" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div></div></div><Divider/></div>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='gallery')return <GallerySection photos={config.gallery} locale={locale}/>;
  if(id==='video')return <div className="jr-sheet jr-video"><Heading>{t.video}</Heading><div><Film src={videoUrl} poster={c.gallery[0]?.src} locale={locale}/></div></div>;
  if(id==='rsvp')return <><GuestDetails config={config} locale={locale}/><RSVPSection locale={locale} mode={mode} guest={guest} deadline={config.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/></>;
  if(id==='gift')return <div className="jr-sheet jr-gift"><GiftIcon/><Heading>{t.gift}</Heading>{mode==='catalog'&&<p className="jr-note">{t.demoGift}</p>}{c.bankAccounts.map((account,index)=><article className="jr-account" key={index}><h3>{account.bank}</h3><p className="jr-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}{c.giftShipping&&<article className="jr-shipping"><h3>{t.shipping}</h3><p>{c.giftShipping.recipient}</p><p className="jr-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p>{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></article>}<Divider/></div>;
  if(id==='rundown')return <div className="jr-sheet jr-rundown"><Heading>{t.rundown}</Heading>{(['akad','resepsi'] as const).map(group=>c.rundown[group].length>0&&<section key={group} className="jr-itinerary"><h3>{c.events[group].title||t[group]}</h3><ol className="jr-timeline">{c.rundown[group].map((item,index)=><li key={index} data-jr-reveal="program"><time>{item.time}</time><span>{item.title}</span></li>)}</ol></section>)}</div>;
  if(id==='turut')return <div className="jr-sheet jr-inviting"><Heading>{t.turut}</Heading>{c.turutMengundang.map((person,index)=><div data-jr-reveal="type" key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}<Divider/></div>;
  if(id==='closing'){
    const share=safeUrl(c.shareUrl),message=[c.shareMessage||`${couple.bride.name} & ${couple.groom.name}`,share].filter(Boolean).join('\n');
    return <div className="jr-sheet jr-closing"><div className="jr-finale-countdown"><p className="jr-kicker">{locale==='en'?'Counting down to our day':'Menuju hari bahagia'}</p><Countdown date={c.weddingDate} locale={locale}/></div><Heading>{c.closing.heading}</Heading><p className="jr-prose" data-jr-reveal="type">{c.closing.text}</p>{c.gallery[0]&&<div className="jr-closing-photo"><Photo src={c.gallery[0].src} alt={c.gallery[0].alt} motion="photo"/></div>}<p className="jr-closing-names">{couple.bride.name} &amp; {couple.groom.name}</p>{c.closing.source&&<p className="jr-note">{c.closing.source}</p>}{share&&mode==='public'&&<a className="jr-text-button" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">{t.share}</a>}<Divider/><footer className="jr-brand" aria-label="Rimba Digital"><RimbaLogo/></footer></div>;
  }
  return null;
}
