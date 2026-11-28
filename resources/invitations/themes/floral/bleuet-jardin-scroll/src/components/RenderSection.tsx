import {useEffect,useState} from 'react';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {countdown,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {GuestIcon,Heading,FloralDivider} from './Stationery';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import EventSection from './sections/EventSection';
import DressCodeSection from './sections/DressCodeSection';
import GallerySection from './sections/GallerySection';

function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="bj-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index}><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt><dd>{String(value).padStart(2,'0')}</dd></div>)}</dl>;
}
function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="bj-button" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="bj-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
function GuestDetails({config,locale}:{config:InvitationConfig;locale:Locale}){
  const en=locale==='en',info=config.entitlements.customStyle?config.guestInfo:null;
  const rows=([['transport',info?.transport],['accommodation',info?.accommodation],['note',info?.note]] as const).filter(([,value])=>typeof value==='string'&&value.trim());
  if(!rows.length)return null;
  return <aside className="bj-sheet bj-guest-details"><Heading>{en?'Before the celebration':'Sebelum Hari Bahagia'}</Heading>{rows.map(([kind,text])=><details className="bj-guest-detail" key={kind}><summary><GuestIcon kind={kind}/><span>{kind==='transport'?(en?'Transport':'Transportasi'):kind==='accommodation'?(en?'Accommodation':'Penginapan'):(en?'A little note':'Catatan dari kami')}</span></summary><p>{text}</p></details>)}</aside>;
}
export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple;
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} />;
  if(id==='greeting')return <div className="bj-sheet bj-greeting"><Heading>{c.greeting.heading}</Heading><p className="bj-prose" data-bj-reveal="type">{c.greeting.text}</p>{couple.quote&&<blockquote data-bj-reveal="type">{couple.quote}</blockquote>}<FloralDivider/></div>;
  if(id==='couple')return <div className="bj-sheet bj-couple"><Heading>{t.couple}</Heading>{[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram);return <article className="bj-person" key={index}><div className="bj-person-photo" data-bj-reveal="photo"><Photo src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)}/></div><div data-bj-reveal="type"><h3>{person.fullName||person.name}</h3><p>{person.parents}</p>{ig&&<a className="bj-text-button" href={ig} target="_blank" rel="noopener noreferrer">@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}</div>{index===0&&<span className="bj-person-amp" aria-hidden="true">&amp;</span>}</article>;})}</div>;
  if(id==='lovestory')return <div className="bj-sheet bj-story"><Heading>{t.lovestory}</Heading>{c.loveStory.map((chapter,index)=><article key={index}>{safeUrl(chapter.image,true)&&<div className="bj-story-photo" data-bj-reveal="photo"><Photo src={chapter.image} alt={chapter.chapter}/></div>}<div className="bj-story-copy" data-bj-reveal="type">{chapter.year&&<p className="bj-kicker">{chapter.year}</p>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div></article>)}</div>;
  if(id==='akad'||id==='resepsi')return <EventSection id={id} config={c} locale={locale}>{id==='akad'&&<Countdown date={c.weddingDate} locale={locale}/>}</EventSection>;
  if(id==='dresscode')return <DressCodeSection dressCode={c.dressCode} locale={locale}/>;
  if(id==='gallery')return <GallerySection photos={config.gallery} locale={locale}/>;
  if(id==='video')return <div className="bj-sheet bj-video"><Heading>{t.video}</Heading><div><Film src={videoUrl} poster={c.gallery[0]?.src} locale={locale}/></div></div>;
  if(id==='rsvp')return <><GuestDetails config={config} locale={locale}/><RSVPSection locale={locale} mode={mode} guest={guest} deadline={config.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/></>;
  if(id==='gift')return <div className="bj-sheet bj-gift"><Heading>{t.gift}</Heading>{mode==='catalog'&&<p className="bj-note">{t.demoGift}</p>}{c.bankAccounts.map((account,index)=><article className="bj-account" key={index}><h3>{account.bank}</h3><p className="bj-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}{c.giftShipping&&<article className="bj-shipping"><h3>{t.shipping}</h3><p>{c.giftShipping.recipient}</p><p className="bj-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p>{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></article>}<FloralDivider/></div>;
  if(id==='rundown')return <div className="bj-sheet bj-rundown"><Heading>{t.rundown}</Heading><p className="bj-program-hint">{locale==='en'?'Swipe through the day':'Geser untuk melihat rangkaian acara'}</p>{(['akad','resepsi'] as const).map(group=>c.rundown[group].length>0&&<section key={group} className="bj-itinerary"><h3>{c.events[group].title||t[group]}</h3><ol className="bj-timeline" tabIndex={0} aria-label={locale==='en'?'Swipe or scroll to explore the schedule':'Geser atau gulir untuk melihat susunan acara'}>{c.rundown[group].map((item,index)=><li key={index} data-bj-reveal="type"><time>{item.time}</time><span>{item.title}</span></li>)}</ol></section>)}</div>;
  if(id==='turut')return <div className="bj-sheet bj-inviting"><Heading>{t.turut}</Heading>{c.turutMengundang.map((person,index)=><div data-bj-reveal="type" key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}<FloralDivider/></div>;
  if(id==='closing'){
    const share=safeUrl(c.shareUrl),message=[c.shareMessage||`${couple.bride.name} & ${couple.groom.name}`,share].filter(Boolean).join('\n');
    return <div className="bj-sheet bj-closing"><Heading>{c.closing.heading}</Heading><p className="bj-prose" data-bj-reveal="type">{c.closing.text}</p>{c.gallery[0]&&<div className="bj-closing-photo" data-bj-reveal="photo"><Photo src={c.gallery[0].src} alt={c.gallery[0].alt}/></div>}<p className="bj-closing-names">{couple.bride.name} &amp; {couple.groom.name}</p>{c.closing.source&&<p className="bj-note">{c.closing.source}</p>}{share&&mode==='public'&&<a className="bj-text-button" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">{t.share}</a>}<FloralDivider/><footer className="bj-brand" aria-label="Rimba Digital"><RimbaLogo/></footer></div>;
  }
  return null;
}
