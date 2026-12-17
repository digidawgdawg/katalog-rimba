import {useEffect,useRef,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,instagramUrl,roman,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {ArchPhoto,Candles,Chandelier,Divider,Drapes,GiltFrame,Monogram,Ornament,OvalPhoto,Pillar,Rose,Satin,Script,WaxSeal,aos} from './Stationery';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import RundownSection from './sections/RundownSection';

/** The reference's save-the-date: four gold rings counting down, each rising 200ms after the last. */
function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="tr-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index} {...aos('fade-up',1200,100+index*200)}><dd>{String(value).padStart(2,'0')}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="tr-button tr-button-dark" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="tr-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
/** Weekday | day | month | year inside a gilt cartouche, like the reference's agenda date. */
function DateBox({iso,locale}:{iso:string;locale:Locale}){
  const date=new Date(iso);if(Number.isNaN(date.getTime()))return null;
  const part=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone:'Asia/Jakarta',...options}).format(date);
  return <div className="tr-datebox" {...aos('zoom-in',1000)}><p className="tr-datebox-day">{part({weekday:'long'})}</p><p className="tr-date-crest"><span>{part({day:'2-digit'})}</span><span>{part({month:'long'})}</span><span>{part({year:'numeric'})}</span></p></div>;
}
function EventBlock({id,config,locale}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <article className={`tr-event tr-event-${id}`}>
    <Ornament name="tr-ring-marker" className="tr-rings" motion={aos('zoom-out',1400,800)}/>
    <h3 className="tr-script tr-script-ink" {...aos('zoom-in',1000,450)}>{event.title||t[id]}</h3>
    {event.time&&<p className="tr-event-time" {...aos('zoom-in',1000,450)}>{event.time}</p>}
    <p className="tr-venue" {...aos('zoom-in',1000)}>{event.venue}</p>
    {event.address&&<p className="tr-address" {...aos('zoom-in',1000)}>{event.address}</p>}
    <div className="tr-actions" {...aos('zoom-in',1000)}>{maps&&<a className="tr-button tr-button-dark" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="tr-text-button" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
  </article>;
}

/** Parchment chapters on a swipe track with page dots, after the reference's love-story slider. */
function StoryTrack({config,locale}:{config:InvitationConfig;locale:Locale}){
  const track=useRef<HTMLDivElement>(null),[current,setCurrent]=useState(0),t=getCopy(locale),chapters=config.loveStory;
  return <><div className="tr-story-track" ref={track} tabIndex={0} role="region" aria-label={t.lovestory} data-slide-interactive onScroll={()=>{const node=track.current;if(!node)return;setCurrent(Math.round(node.scrollLeft/Math.max(1,node.clientWidth*.86)));}}>
    {chapters.map((chapter,index)=><article className="tr-parchment" key={index} aria-roledescription="slide" aria-label={`${t.chapter} ${roman(index)}`}>
      {safeUrl(chapter.image,true)&&<div className="tr-story-photo"><Photo src={chapter.image} alt={chapter.chapter}/></div>}
      {chapter.year&&<p className="tr-story-year">{chapter.year}</p>}
      <h3>{chapter.chapter}</h3><p>{chapter.description}</p>
      <WaxSeal/>
    </article>)}
  </div>{chapters.length>1&&<p className="tr-dots" aria-hidden="true">{chapters.map((_,index)=><i key={index} data-active={index===current}/>)}</p>}</>;
}

const SIZES=['big','small','medium','medium','small'] as const;

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,animated=true,sectionIds=[]}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;animated?:boolean;sectionIds?:string[]}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,premium=c.entitlements.customStyle,gallery=config.gallery;
  const fallback=couple.bride.name.slice(0,1);
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="tr-sec tr-greeting">
    {premium&&gallery[1]&&<GiltFrame className="tr-greeting-painting" shape="landscape" src={gallery[1].src} alt={gallery[1].alt} fallback={fallback} motion={aos('zoom-in',2500,1100)}/>}
    <div className="tr-quote-card" {...aos('fade-up',1000)}>
      <h2 className="tr-script tr-script-ink">{c.greeting.heading}</h2>
      <p className="tr-prose">{c.greeting.text}</p>
      {couple.quote&&<blockquote>“{couple.quote}”</blockquote>}
    </div>
    {gallery[2]&&<div className="tr-greeting-medallion"><OvalPhoto src={gallery[2].src} alt={gallery[2].alt} fallback={fallback} motion={aos('zoom-in',2500,1900)}/>{premium&&<Rose side="left" tone="maroon" delay={2300}/>}</div>}
  </div>;
  if(id==='couple')return <div className="tr-sec tr-couple"><Script>{t.couple}</Script><p className="tr-lede" {...aos('fade-up',1000)}>{t.coupleIntro}</p>
    {[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram),side=index===0?'bride':'groom';return <article className={`tr-person tr-person-${side}`} key={side}>
      <h3 className="tr-script tr-person-name" {...aos('fade-up',1000)}>{person.fullName||person.name}</h3>
      <p className="tr-parents" {...aos('fade-up',1000)}>{person.parents}</p>
      {ig&&<a className="tr-ig" href={ig} target="_blank" rel="noopener noreferrer" {...aos('fade-up',1000)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}
      <div className="tr-person-stage">
        {premium&&<Ornament name="tr-satin" className="tr-person-satin" motion={aos(index===0?'fade-up-left':'fade-up-right',2500,1050)}/>}
        <GiltFrame src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} motion={aos('zoom-out',1000)}/>
        {premium&&<Rose side={index===0?'left':'right'} tone={index===0?'maroon':'ivory'} delay={1550}/>}
        {premium&&<Candles className="tr-person-candles" motion={aos('zoom-in',2500,1950)}/>}
      </div>
      {index===0&&<Divider className="tr-separator" motion={aos('zoom-in',1500)}/>}
    </article>;})}
  </div>;
  if(id==='akad')return <>
    <div className="tr-sec tr-savedate">
      <div className="tr-stage-box" {...aos('zoom-out',1200)}>
        <Pillar side="left"/><Pillar side="right"/>
        <Chandelier className="tr-stage-chandelier" delay={600}/>
        <Script className="tr-savedate-title">{t.saveDate}</Script>
        <Countdown date={c.weddingDate} locale={locale}/>
        {calendarUrl(c.events.akad,couple)&&<a className="tr-text-button tr-calendar" href={calendarUrl(c.events.akad,couple)} target="_blank" rel="noopener noreferrer" {...aos('fade-up',1000,800)}>{t.calendar}</a>}
        <Candles className="tr-stage-candles tr-stage-candles-left" motion={aos('fade-right',2500,1100)}/>
        <Candles className="tr-stage-candles tr-stage-candles-right" motion={aos('fade-left',2500,1100)} smoke={premium}/>
        {premium&&<><Rose side="left" tone="maroon" className="tr-stage-rose" delay={1300}/><Rose side="right" tone="maroon" className="tr-stage-rose" delay={1500}/></>}
        <Satin className="tr-stage-satin" delay={600}/>
      </div>
    </div>
    <div className="tr-agenda tr-agenda-open">
      <Drapes className="tr-agenda-drapes" delay={900}/>
      {premium&&<Chandelier className="tr-agenda-chandelier" delay={2300}/>}
      <div className="tr-panel" {...aos('zoom-out',1200)}>
        <Script className="tr-script-ink tr-agenda-title" motion={aos('zoom-in',1500)}>{t.weddingDay}</Script>
        <DateBox iso={c.events.akad.startISO||c.weddingDate} locale={locale}/>
        <EventBlock id="akad" config={c} locale={locale}/>
      </div>
    </div>
  </>;
  if(id==='resepsi'){
    const solo=!sectionIds.includes('akad');
    return <div className={`tr-agenda tr-agenda-close${solo?' tr-agenda-solo':''}`}>
      <div className="tr-panel">
        {solo&&<><Script className="tr-script-ink tr-agenda-title" motion={aos('zoom-in',1500)}>{t.weddingDay}</Script><DateBox iso={c.events.resepsi.startISO||c.weddingDate} locale={locale}/></>}
        {!solo&&<Divider className="tr-panel-rule"/>}
        <EventBlock id="resepsi" config={c} locale={locale}/>
      </div>
    </div>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='gallery')return <div className="tr-sec tr-gallery"><Script>{t.gallery}</Script><PhotoLightbox photos={gallery} locale={locale} prefix="tr" showNavigation={false} renderGallery={({photos,openPhoto})=><div className="tr-collage">
    {photos.map((photo,index)=>{const size=SIZES[index%SIZES.length];return <button type="button" key={`${photo.src}-${index}`} data-photo={index} className={`tr-gallery-photo tr-collage-${size}`} aria-label={`${locale==='en'?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)} {...aos('zoom-in',1000,(index%3)*120)}>
      <GiltFrame shape={size==='small'?'portrait':'landscape'} src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} fallback={fallback} motion={null}/>
    </button>;})}
  </div>}/></div>;
  if(id==='video')return <div className="tr-sec tr-video"><Script>{t.video}</Script><div className="tr-footage" {...aos('zoom-in',1000)}><Film src={videoUrl} poster={c.gallery[0]?.src} locale={locale}/><p className="tr-footage-caption" {...aos('fade-up',1000)}><span aria-hidden="true">♥</span>{t.footage}</p></div></div>;
  if(id==='lovestory')return <div className="tr-sec tr-story"><Script className="tr-story-title" motion={aos('zoom-in',2500)}>{t.lovestory}</Script><div {...aos('zoom-out',1200,600)}><StoryTrack config={c} locale={locale}/></div></div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={premium?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="tr-sec tr-gift"><Script motion={aos('zoom-in',1500)}>{t.gift}</Script>
    <p className="tr-lede" {...aos('fade-up',1000)}>{t.giftIntro}</p>
    <Ornament name="gift-envelope" className="tr-envelope tr-sway" motion={aos('zoom-in-up',1900,400)}/>
    {mode==='catalog'&&<p className="tr-note">{t.demoGift}</p>}
    {c.bankAccounts.map((account,index)=><article className="tr-ivory-card tr-account" key={index} {...aos('fade-up',1200,500)}><h3>{account.bank}</h3><p className="tr-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}
    {c.giftShipping&&<article className="tr-ivory-card tr-account tr-shipping" {...aos('fade-up',1200,500)}><h3>{t.shipping}</h3><p>{c.giftShipping.recipient}</p><p className="tr-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p>{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></article>}
  </div>;
  if(id==='rundown')return <RundownSection config={c} locale={locale}/>;
  if(id==='turut')return <div className="tr-sec tr-inviting"><Script>{t.turut}</Script><Divider/>{c.turutMengundang.map((person,index)=><div className="tr-family" {...aos('fade-up',1000,index*120)} key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}</div>;
  if(id==='closing'){
    const photo=c.gallery[0];
    return <>
      <div className="tr-sec tr-thanks">
        {premium&&gallery[3]&&<GiltFrame className="tr-thanks-painting tr-thanks-painting-left" shape="portrait" src={gallery[3].src} alt={gallery[3].alt} fallback={fallback} motion={aos('fade-right',2500,600)}/>}
        {premium&&gallery[4]&&<GiltFrame className="tr-thanks-painting tr-thanks-painting-right" shape="portrait" src={gallery[4].src} alt={gallery[4].alt} fallback={fallback} motion={aos('fade-left',2500,900)}/>}
        <Script motion={aos('zoom-in',1500)}>{c.closing.heading}</Script>
        <p className="tr-prose" {...aos('fade-up',1200,300)}>{c.closing.text}</p>
        <p className="tr-signoff" {...aos('fade-up',1200,500)}><span>{locale==='en'?'With love,':'Dengan cinta,'}</span>{couple.bride.name} &amp; {couple.groom.name}</p>
        <div className="tr-stairway" aria-hidden="true" {...aos('zoom-out',2000,600)}>
          <Ornament name="tr-red-carpet-stairs"/>
          {premium&&<Candles className="tr-stairway-candles tr-stairway-candles-left" motion={aos('zoom-in-up',1900,1300)}/>}
          {premium&&<Candles className="tr-stairway-candles tr-stairway-candles-right" motion={aos('zoom-in-up',1900,1500)} smoke/>}
        </div>
      </div>
      <div className="tr-sec tr-footnote">
        <Monogram couple={couple} motion={aos('fade-down',2000)}/>
        <p className="tr-eyebrow" {...aos('fade-up',1000,200)}>{c.coverTitle||t.cover}</p>
        <p className="tr-script tr-footnote-names" {...aos('zoom-in',1500,300)}>{couple.bride.name} &amp; {couple.groom.name}</p>
        {(couple.hashtag||c.closing.source)&&<p className="tr-hashtag" {...aos('fade-up',1000,400)}>{couple.hashtag||c.closing.source}</p>}
        <div className="tr-footnote-stage">
          {photo&&<ArchPhoto src={photo.src} alt={photo.alt} fallback={fallback} motion={aos('zoom-out',2000,300)}/>}
          {premium&&<><Candles className="tr-footnote-candles" motion={aos('fade-right',2500,1200)} smoke/><Rose side="left" tone="maroon" delay={1600}/><Rose side="right" delay={1800}/></>}
          <Satin className="tr-footnote-satin" delay={900}/>
        </div>
      </div>
      <footer className="tr-brand" aria-label="Rimba Digital"><RimbaLogo/></footer>
    </>;
  }
  return null;
}
