import {useEffect,useRef,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {FallingLeaves,Foliage,Heading,Icon,Ornament,Portrait,Script,Vines,adorn,reveal} from './Stationery';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import RundownSection from './sections/RundownSection';

/** Four outlined boxes in a row, rising one after another and ticking once a second while visible. */
function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="sv-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index} {...reveal('rise')}><dd>{value}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function CopyButton({value,locale,label,tone='light'}:{value:string;locale:Locale;label?:string;tone?:'light'|'dark'}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className={`sv-copy sv-copy-${tone}`} onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/></svg>{state==='copied'?t.copied:label||t.copy}</button><span className="sv-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
/** The day in white script on a sage band that fades to the page on its right, the date tracked beneath. */
function DayBand({iso,locale,timeZone}:{iso:string;locale:Locale;timeZone:string}){
  const date=new Date(iso);if(Number.isNaN(date.getTime()))return null;
  const part=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone,...options}).format(date);
  return <div className="sv-day-band" {...reveal('rise')}>
    <p className="sv-script sv-weekday">{part({weekday:'long'})}</p>
    <p className="sv-tracked"><time dateTime={iso}>{part({day:'numeric',month:'long',year:'numeric'})}</time></p>
  </div>;
}

/** One ceremony on a white card: icon, serif title, the time in an outlined pill, venue, address, map. */
function EventCard({id,config,locale}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <article className={`sv-event sv-event-${id}`} data-sv-group>
    <Ornament name="sv-blossom" className="sv-event-blossom" motion={adorn('zoom-in')}/>
    <span className="sv-event-icon" {...reveal('zoom-in')}><Icon name={id==='akad'?'rings':'glasses'}/></span>
    <Heading as="h3" motion={reveal('rise')}>{event.title||t[id]}</Heading>
    {event.time&&<p className="sv-pill" {...reveal('rise')}>{event.time}</p>}
    <p className="sv-venue" {...reveal('rise')}>{event.venue}</p>
    {event.address&&<p className="sv-address" {...reveal('rise')}>{event.address}</p>}
    <div className="sv-actions" {...reveal('rise')}>{maps&&<a className="sv-button sv-button-line" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="sv-button sv-button-line" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
  </article>;
}

/**
 * Chapters as one tall photograph at a time with the words laid over it in white: the chapter in
 * script, the year tracked, the story beneath (scrolling inside the card when it runs long). Arrows on
 * the photo's edges, a line per chapter below; pages cross-fade like the reference's slider.
 */
function StoryBook({config,locale}:{config:InvitationConfig;locale:Locale}){
  const [current,setCurrent]=useState(0),t=getCopy(locale),chapters=config.loveStory,count=chapters.length;
  if(!count)return null;
  const go=(step:number)=>setCurrent(index=>Math.max(0,Math.min(count-1,index+step)));
  return <div className="sv-book" role="region" aria-roledescription={locale==='en'?'carousel':'korsel'} aria-label={t.lovestory} data-slide-interactive>
    {chapters.map((chapter,index)=><article className="sv-page" key={index} data-active={index===current} aria-hidden={index!==current} aria-roledescription="slide" aria-label={`${index+1} / ${count}`}>
      <div className="sv-page-photo"><Photo src={safeUrl(chapter.image,true)?chapter.image:undefined} alt={chapter.chapter} fallback={String(index+1)}/></div>
      <div className="sv-page-copy" tabIndex={index===current?0:-1}><h3 className="sv-script">{chapter.chapter}</h3>{chapter.year&&<p className="sv-tracked sv-page-year">{chapter.year}</p>}<p>{chapter.description}</p></div>
    </article>)}
    {count>1&&<>
      <button type="button" className="sv-arrow sv-arrow-prev" aria-label={t.previous} disabled={current===0} onClick={()=>go(-1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" className="sv-arrow sv-arrow-next" aria-label={t.next} disabled={current===count-1} onClick={()=>go(1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      <p className="sv-lines" aria-hidden="true">{chapters.map((_,index)=><i key={index} data-active={index===current}/>)}</p>
      <p className="sr-only" aria-live="polite">{current+1} / {count}</p>
    </>}
  </div>;
}

/** One photograph at a time in a round-cornered window; a strip of thumbnails slides in from the right. */
function Carousel({photos,openPhoto,locale,fallback}:{photos:{src:string;alt:string}[];openPhoto:(index:number,trigger:HTMLButtonElement)=>void;locale:Locale;fallback:string}){
  const track=useRef<HTMLDivElement>(null),thumbs=useRef<HTMLDivElement>(null),[current,setCurrent]=useState(0),t=getCopy(locale),en=locale==='en';
  const go=(index:number)=>{const node=track.current,slide=node?.children[Math.max(0,Math.min(photos.length-1,index))] as HTMLElement|undefined;if(node&&slide)node.scrollTo({left:slide.offsetLeft,behavior:'smooth'});};
  useEffect(()=>{const strip=thumbs.current,thumb=strip?.children[current] as HTMLElement|undefined;if(strip&&thumb)strip.scrollTo({left:thumb.offsetLeft-(strip.clientWidth-thumb.clientWidth)/2,behavior:'smooth'});},[current]);
  return <>
    <div className="sv-carousel" ref={track} tabIndex={0} role="region" aria-label={en?'Swipe photo gallery':'Galeri foto yang dapat digeser'} {...reveal('rise')} onScroll={()=>{const node=track.current;if(node)setCurrent(Math.round(node.scrollLeft/Math.max(1,node.clientWidth)));}}
      onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();go(current+(event.key==='ArrowRight'?1:-1));}}}>
      {photos.map((photo,index)=><button type="button" key={`${photo.src}-${index}`} data-photo={index} data-active={index===current} className="sv-slide" aria-label={`${en?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)}>
        <Photo src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} fallback={fallback}/>
      </button>)}
    </div>
    {photos.length>1&&<div className="sv-thumbs" ref={thumbs} role="group" aria-label={en?'Choose a photo':'Pilih foto'}>
      {photos.map((photo,index)=><button type="button" key={`${photo.src}-thumb-${index}`} className="sv-thumb" aria-label={`${en?'Show photo':'Tampilkan foto'} ${index+1}`} aria-current={index===current||undefined} onClick={()=>go(index)} {...reveal('left')}><Photo src={photo.src} alt="" fallback={fallback}/></button>)}
    </div>}
    {photos.length>1&&<p className="sr-only" role="status">{current+1} / {photos.length}</p>}
  </>;
}

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,sectionIds=[]}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;animated?:boolean;sectionIds?:string[]}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,gallery=config.gallery,timeZone=c.timeZone||'Asia/Jakarta';
  const fallback=couple.bride.name.slice(0,1);
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.sectionPhotos?.cover?.[0]?.src||c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="sv-sec sv-greeting sv-tone-deep" data-sv-group>
    <Foliage name="sv-eucalyptus" className="sv-greeting-sprig" origin="0% 50%" motion={adorn('zoom-in')}/>
    <Script>{c.greeting.heading||t.greeting}</Script>
    <p className="sv-prose" {...reveal('rise')}>{c.greeting.text}</p>
    {couple.quote&&<blockquote {...reveal('rise')}>“{couple.quote}”</blockquote>}
  </div>;
  if(id==='couple')return <div className="sv-sec sv-couple">
    <header data-sv-group><Script>{t.couple}</Script><p className="sv-lede" {...reveal('rise')}>{t.coupleIntro}</p></header>
    {[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram),side=index===0?'start':'end';return <article className={`sv-person sv-person-${side}`} key={side} data-sv-group>
      <div className="sv-person-card">
        <Portrait src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} motion={reveal('zoom-in')}/>
        <p className="sv-role" {...reveal('rise')}>{index===0?t.bride:t.groom}</p>
        <Heading as="h3" className="sv-person-name" motion={reveal('rise')}>{person.fullName||person.name}</Heading>
        <p className="sv-parents" {...reveal('rise')}>{person.parents}</p>
        {ig&&<a className="sv-ig" href={ig} target="_blank" rel="noopener noreferrer" {...reveal('rise')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}
      </div>
      {index===0&&<p className="sv-script sv-separator" aria-hidden="true" {...reveal('zoom-in')}>&amp;</p>}
    </article>;})}
  </div>;
  if(id==='akad')return <>
    <div className="sv-sec sv-savedate" data-sv-group>
      <Script>{t.saveDate}</Script>
      <p className="sv-tracked" {...reveal('rise')}>{formatDate(c.weddingDate,locale)}</p>
      <Ornament name="sv-fern" className="sv-fern" motion={adorn('zoom-in')}/>
      <Countdown date={c.weddingDate} locale={locale}/>
      {calendarUrl(c.events.akad,couple)&&<a className="sv-button sv-button-line" href={calendarUrl(c.events.akad,couple)} target="_blank" rel="noopener noreferrer" {...reveal('rise')}><span aria-hidden="true">+</span> {t.calendar}</a>}
    </div>
    <div className="sv-sec sv-agenda">
      <header data-sv-group><Heading>{t.weddingDay}</Heading><p className="sv-lede sv-italic" {...reveal('rise')}>{t.weddingDayIntro}</p><DayBand iso={c.events.akad.startISO||c.weddingDate} locale={locale} timeZone={timeZone}/></header>
      <EventCard id="akad" config={c} locale={locale}/>
    </div>
  </>;
  if(id==='resepsi'){
    const solo=!sectionIds.includes('akad');
    return <div className={`sv-sec sv-agenda sv-agenda-second${solo?' sv-agenda-solo':''}`}>
      {solo&&<header data-sv-group><Heading>{t.weddingDay}</Heading><p className="sv-lede sv-italic" {...reveal('rise')}>{t.weddingDayIntro}</p><DayBand iso={c.events.resepsi.startISO||c.weddingDate} locale={locale} timeZone={timeZone}/></header>}
      <EventCard id="resepsi" config={c} locale={locale}/>
    </div>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='gallery')return <div className="sv-sec sv-gallery sv-tone-sage" data-sv-group>
    <Heading>{t.gallery}</Heading><p className="sv-lede sv-italic" {...reveal('rise')}>{t.galleryIntro}</p>
    <PhotoLightbox photos={gallery} locale={locale} prefix="sv" renderGallery={({photos,openPhoto})=><Carousel photos={photos} openPhoto={openPhoto} locale={locale} fallback={fallback}/>}/>
  </div>;
  if(id==='video')return <div className="sv-sec sv-video sv-tone-sage" data-sv-group>
    <Heading>{t.video}</Heading>
    <div className="sv-footage" {...reveal('zoom-in')}><Film src={videoUrl} poster={c.sectionPhotos?.video?.[0]?.src||c.gallery[0]?.src} locale={locale}/></div>
    <p className="sv-lede sv-italic" {...reveal('rise')}>{t.footage}</p>
  </div>;
  if(id==='lovestory')return <div className="sv-sec sv-story" data-sv-group>
    <Heading>{t.lovestory}</Heading>
    <div {...reveal('rise')}><StoryBook config={c} locale={locale}/></div>
  </div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={c.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="sv-sec sv-gift" data-sv-group>
    <Script>{t.gift}</Script>
    <p className="sv-lede sv-italic" {...reveal('rise')}>{t.giftIntro}</p>
    {mode==='catalog'&&<p className="sv-note" {...reveal('rise')}>{t.demoGift}</p>}
    {c.bankAccounts.map((account,index)=><section className="sv-account" key={index} aria-label={account.bank} {...reveal('rise')}>
      <h3>{account.bank}</h3>
      <p className="sv-account-label">{t.accountNumber}</p><p className="sv-account-number">{account.number}</p>
      <p className="sv-account-label">{t.accountName}</p><p className="sv-account-name">{account.name}</p>
      <CopyButton value={account.number} locale={locale} tone="dark"/>
      <Ornament name="sv-branch" className="sv-account-branch" mirror motion={adorn('fade')}/>
    </section>)}
    {c.giftShipping&&<section className="sv-shipping" aria-label={t.shipping} {...reveal('rise')}>
      <Ornament name="sv-blossom" className="sv-shipping-blossom"/>
      <Heading as="h3" motion={reveal('fade')}>{t.shipping}</Heading><p className="sv-note">{t.shippingIntro}</p>
      <p className="sv-shipping-name">{c.giftShipping.recipient}</p><p className="sv-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p className="sv-note">{c.giftShipping.notes}</p>}
      <CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale} label={t.copyAddress}/>
    </section>}
  </div>;
  if(id==='rundown')return <RundownSection config={c} locale={locale}/>;
  if(id==='turut')return <div className="sv-sec sv-inviting" data-sv-group>
    <Heading>{t.turut}</Heading>
    {c.turutMengundang.map((person,index)=><div className="sv-family" {...reveal('rise')} key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}
  </div>;
  if(id==='closing')return <>
    <div className="sv-sec sv-thanks" data-sv-group>
      <Heading>{c.closing.heading||t.closing}</Heading>
      <p className="sv-prose" {...reveal('rise')}>{c.closing.text}</p>
      <p className="sv-signoff" {...reveal('rise')}><span>{locale==='en'?'With love,':'Dengan cinta,'}</span>{couple.bride.name} &amp; {couple.groom.name}</p>
    </div>
    <div className="sv-sec sv-footnote sv-tone-deep" data-sv-group>
      <Vines/>
      <FallingLeaves/>
      <p className="sv-tracked" {...reveal('rise')}>{formatDate(c.weddingDate,locale)}</p>
      <p className="sv-script sv-footnote-names" {...reveal('rise')}><span>{couple.bride.name}</span> <span className="sv-amp">&amp;</span> <span>{couple.groom.name}</span></p>
      {(couple.hashtag||c.closing.source)&&<p className="sv-hashtag" {...reveal('rise')}>{couple.hashtag||c.closing.source}</p>}
      <p className="sv-lede sv-italic" {...reveal('rise')}>{t.ending}</p>
    </div>
    <footer className="sv-brand" aria-label="Rimba Digital"><RimbaLogo/></footer>
  </>;
  return null;
}
