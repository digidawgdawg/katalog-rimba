import {useEffect,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {Heading,Icon,Meadow,Ornament,Plant,Portrait,SeamCluster,adorn,reveal} from './Botanica';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import RundownSection from './sections/RundownSection';

/** Four hollow rings that tick once a second while the page is visible, rising 200ms apart. */
function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="pb-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index} {...reveal('rise')}><dd>{value}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function CopyButton({value,locale,label}:{value:string;locale:Locale;label?:string}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="pb-copy" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:label||t.copy}</button><span className="pb-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
const dateParts=(iso:string,locale:Locale,timeZone:string)=>{
  const date=new Date(iso);if(Number.isNaN(date.getTime()))return null;
  const part=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone,...options}).format(date);
  return {weekday:part({weekday:'long'}),date:part({day:'numeric',month:'long',year:'numeric'})};
};

/**
 * Save the date: a rounded maroon card whose photograph melts into the maroon below it, the date
 * in wide-spaced capitals, the countdown rings and a quiet link to add the day to a calendar.
 */
function SaveTheDate({c,locale,event}:{c:InvitationConfig;locale:Locale;event:'akad'|'resepsi'}){
  const t=getCopy(locale),calendar=calendarUrl(c.events[event],c.couple),photo=c.sectionPhotos?.cover?.[0]?.src||c.gallery[0]?.src;
  return <div className="pb-sec pb-savedate-sec" data-pb-group>
    <article className="pb-savedate" {...reveal('settle')}>
      <div className="pb-savedate-photo" {...reveal('zoom-up')}><Photo src={photo} alt={`${t.photo} ${c.couple.bride.name} & ${c.couple.groom.name}`} fallback=""/></div>
      <div className="pb-savedate-copy">
        <Heading className="pb-on-maroon">{t.saveDate}</Heading>
        <p className="pb-savedate-date" {...reveal('rise')}>{formatDate(c.weddingDate,locale)}</p>
        <Countdown date={c.weddingDate} locale={locale}/>
        {calendar&&<a className="pb-line-link pb-on-maroon" href={calendar} target="_blank" rel="noopener noreferrer" {...reveal('rise')}>{t.calendar}</a>}
      </div>
    </article>
  </div>;
}

/** "It's the day": the weekday in large display type over the full date. */
function DayHeader({iso,locale,timeZone}:{iso:string;locale:Locale;timeZone:string}){
  const t=getCopy(locale),parts=dateParts(iso,locale,timeZone);
  return <header className="pb-dayheader" data-pb-group>
    <Heading>{t.weddingDay}</Heading>
    {parts&&<p className="pb-weekday" {...reveal('rise')}>{parts.weekday},</p>}
    {parts&&<p className="pb-fulldate" {...reveal('rise')}><time dateTime={iso}>{parts.date}</time></p>}
  </header>;
}

/**
 * One event inside the maroon capsule. Consecutive events and the attire block share one capsule:
 * the stylesheet flattens the joins between neighbouring capsule sections.
 */
function EventCapsule({id,c,locale}:{id:'akad'|'resepsi';c:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),event=c.events[id],maps=safeUrl(event.mapsUrl);
  return <div className="pb-capsule" data-pb-group>
    <span className="pb-event-icon" {...reveal('zoom')}><Icon name={id==='akad'?'rings':'glasses'}/></span>
    <h3 className="pb-heading pb-event-title" {...reveal('zoom')}>{event.title||t[id]}</h3>
    {event.time&&<p className="pb-event-time" {...reveal('rise')}>{event.time}</p>}
    {event.venue&&<p className="pb-venue" {...reveal('rise')}>{event.venue}</p>}
    {event.address&&<p className="pb-address" {...reveal('rise')}>{event.address}</p>}
    {maps&&<a className="pb-line-link pb-on-maroon" href={maps} target="_blank" rel="noopener noreferrer" {...reveal('rise')}>{t.maps}</a>}
  </div>;
}

/** Chapters one at a time: the photograph fills a rounded card and the words sit on its shade. */
function StoryBook({config,locale}:{config:InvitationConfig;locale:Locale}){
  const [current,setCurrent]=useState(0),t=getCopy(locale),chapters=config.loveStory,count=chapters.length;
  if(!count)return null;
  const go=(step:number)=>setCurrent(index=>(index+step+count)%count);
  return <div className="pb-book" role="region" aria-roledescription={locale==='en'?'carousel':'korsel'} aria-label={t.lovestory} data-slide-interactive>
    <div className="pb-book-pages">{chapters.map((chapter,index)=><article className="pb-page" key={index} data-active={index===current} aria-hidden={index!==current} aria-roledescription="slide" aria-label={`${index+1} / ${count}`}>
      <div className="pb-page-photo"><Photo src={safeUrl(chapter.image,true)?chapter.image:undefined} alt={chapter.chapter} fallback={String(index+1)}/></div>
      <div className="pb-page-copy"><h3>{chapter.chapter}</h3>{chapter.year&&<p className="pb-page-year">{chapter.year}</p>}<p>{chapter.description}</p></div>
    </article>)}</div>
    {count>1&&<div className="pb-book-nav">
      <button type="button" className="pb-arrow" aria-label={t.previous} onClick={()=>go(-1)}>‹</button>
      <p className="pb-dots">{chapters.map((chapter,index)=><button type="button" key={index} aria-label={`${chapter.chapter} (${index+1} / ${count})`} aria-current={index===current||undefined} onClick={()=>setCurrent(index)}/>)}</p>
      <button type="button" className="pb-arrow" aria-label={t.next} onClick={()=>go(1)}>›</button>
    </div>}
  </div>;
}

/** Portraits as a mosaic in a repeating rhythm: one wide, then narrow-wide, then wide-narrow. */
function Mosaic({photos,openPhoto,locale,fallback}:{photos:{src:string;alt:string}[];openPhoto:(index:number,trigger:HTMLButtonElement)=>void;locale:Locale;fallback:string}){
  const t=getCopy(locale),en=locale==='en';
  return <div className="pb-mosaic">{photos.map((photo,index)=><button type="button" key={`${photo.src}-${index}`} className={`pb-tile pb-tile-${index%5}`} aria-label={`${en?'Enlarge photo':'Perbesar foto'} ${index+1}`} {...reveal('left')} onClick={event=>openPhoto(index,event.currentTarget)}>
    <Photo src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} fallback={fallback}/>
  </button>)}</div>;
}

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,sectionIds=[]}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;animated?:boolean;sectionIds?:string[]}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,gallery=config.gallery,timeZone=c.timeZone||'Asia/Jakarta';
  const fallback=couple.bride.name.slice(0,1);
  if(id==='cover')return <CoverSection couple={couple} title={c.coverTitle} locale={locale} heroSrc={c.sectionPhotos?.cover?.[0]?.src||c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="pb-sec pb-verse" data-pb-group data-pb-order="ornaments-first">
    <Ornament name="pb-forest" className="pb-verse-forest" motion={adorn('settle')}/>
    {(couple.quote||c.greeting.text)&&<blockquote className="pb-verse-quote" {...reveal('rise')}>{couple.quote||c.greeting.text}</blockquote>}
  </div>;
  if(id==='couple')return <div className="pb-sec pb-couple">
    <header data-pb-group><Heading>{c.greeting.heading||t.couple}</Heading>{c.greeting.text&&couple.quote&&<p className="pb-lede" {...reveal('rise')}>{c.greeting.text}</p>}</header>
    {[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram),side=index===0?'start':'end';return <article className={`pb-person pb-person-${side}`} key={side} data-pb-group>
      <div className="pb-person-stage">
        <Portrait shape="arch" src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} motion={reveal('zoom')}/>
        <Plant name="pb-sprig" className="pb-person-sprig" mirror={index===1} origin={index===0?'100% 100%':'0% 100%'} motion={adorn('zoom')}/>
      </div>
      <h3 className="pb-heading pb-person-name" {...reveal('rise')}>{person.fullName||person.name}</h3>
      {person.parents&&<p className="pb-parents" {...reveal('rise')}>{person.parents}</p>}
      {ig&&<a className="pb-ig" href={ig} target="_blank" rel="noopener noreferrer" {...reveal('rise')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}
      {index===0&&<p className="pb-heading pb-separator" aria-hidden="true" {...reveal('zoom')}>&amp;</p>}
    </article>;})}
  </div>;
  if(id==='akad')return <>
    <SaveTheDate c={c} locale={locale} event="akad"/>
    <div className="pb-sec pb-capsule-sec">
      <DayHeader iso={c.events.akad.startISO||c.weddingDate} locale={locale} timeZone={timeZone}/>
      <EventCapsule id="akad" c={c} locale={locale}/>
    </div>
  </>;
  if(id==='resepsi'){
    const solo=!sectionIds.includes('akad');
    return <>
      {solo&&<SaveTheDate c={c} locale={locale} event="resepsi"/>}
      <div className="pb-sec pb-capsule-sec">
        {solo&&<DayHeader iso={c.events.resepsi.startISO||c.weddingDate} locale={locale} timeZone={timeZone}/>}
        <EventCapsule id="resepsi" c={c} locale={locale}/>
      </div>
    </>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='rundown')return <RundownSection config={c} locale={locale}/>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={c.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gallery')return <div className="pb-sec pb-gallery" data-pb-group>
    <Plant name="pb-bloom-sunflower" className="pb-gallery-peek" origin="0% 50%" motion={adorn('right')}/>
    <Heading>{t.gallery}</Heading>
    <PhotoLightbox photos={gallery} locale={locale} prefix="pb" renderGallery={({photos,openPhoto})=><Mosaic photos={photos} openPhoto={openPhoto} locale={locale} fallback={fallback}/>}/>
  </div>;
  if(id==='video')return <div className="pb-sec pb-video" data-pb-group>
    <Heading>{t.video}</Heading>
    <div className="pb-footage" {...reveal('zoom')}><Film src={videoUrl} poster={c.sectionPhotos?.video?.[0]?.src||c.gallery[0]?.src} locale={locale}/></div>
    <p className="pb-caption" {...reveal('rise')}>{t.footage}</p>
  </div>;
  if(id==='lovestory')return <div className="pb-sec pb-maroon pb-story">
    <div data-pb-group><SeamCluster/></div>
    <div data-pb-group><Heading className="pb-on-maroon">{t.lovestory}</Heading><div {...reveal('rise')}><StoryBook config={c} locale={locale}/></div></div>
    <div data-pb-group><Meadow/></div>
  </div>;
  if(id==='gift')return <div className="pb-sec pb-gift">
    <div data-pb-group>
      <Heading>{t.gift}</Heading>
      <p className="pb-lede" {...reveal('rise')}>{t.giftIntro}</p>
      {mode==='catalog'&&<p className="pb-note" {...reveal('rise')}>{t.demoGift}</p>}
      <div className="pb-gift-card" {...reveal('rise')}>
        {c.bankAccounts.map((account,index)=><section className="pb-account" key={index} aria-label={account.bank}>
          <h3>{account.bank}</h3>
          <p className="pb-account-label">{t.accountNumber}</p><p className="pb-account-number">{account.number}</p>
          <p className="pb-account-label">{t.accountName}</p><p>{account.name}</p>
          <CopyButton value={account.number} locale={locale}/>
        </section>)}
        {c.giftShipping&&<section className="pb-account pb-shipping" aria-label={t.shipping}>
          <h3>{t.shipping}</h3><p className="pb-account-label">{t.shippingIntro}</p>
          <p className="pb-shipping-name">{c.giftShipping.recipient}</p><p>{c.giftShipping.address}</p>{c.giftShipping.notes&&<p className="pb-account-label">{c.giftShipping.notes}</p>}
          <CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale} label={t.copyAddress}/>
        </section>}
      </div>
    </div>
    <div data-pb-group><Meadow peacocks/></div>
  </div>;
  if(id==='turut')return <div className="pb-sec pb-inviting" data-pb-group>
    <Heading>{t.turut}</Heading>
    {c.turutMengundang.map((person,index)=><div className="pb-family" {...reveal('rise')} key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}
  </div>;
  if(id==='closing')return <>
    <div className="pb-sec pb-thanks" data-pb-group>
      <Heading>{c.closing.heading||t.closing}</Heading>
      <p className="pb-prose" {...reveal('rise')}>{c.closing.text}</p>
    </div>
    <div className="pb-sec pb-maroon pb-finale">
      <div data-pb-group><SeamCluster peacock/></div>
      <div className="pb-finale-copy" data-pb-group>
        <p className="pb-eyebrow pb-on-maroon" {...reveal('rise')}>{c.coverTitle||t.cover}</p>
        <p className="pb-heading pb-finale-names" {...reveal('rise')}>{couple.bride.name} <span className="pb-amp">&amp;</span> {couple.groom.name}</p>
        <p className="pb-finale-date" {...reveal('rise')}>{formatDate(c.weddingDate,locale)}</p>
        {(couple.hashtag||c.closing.source)&&<p className="pb-hashtag pb-on-maroon" {...reveal('rise')}>{couple.hashtag||c.closing.source}</p>}
      </div>
      <div data-pb-group><Meadow/></div>
    </div>
    <footer className="pb-brand" aria-label="Rimba Digital"><RimbaLogo/></footer>
  </>;
  return null;
}
