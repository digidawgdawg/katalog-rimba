import {useEffect,useRef,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,formatDate,instagramUrl,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {Butterfly,FlowerBed,Icon,Ornament,Pillars,Plant,Portrait,Script,adorn,reveal,type Kind} from './Stationery';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import RundownSection from './sections/RundownSection';

/** Each glass tile drifts in from its own corner, like the four panes of an orangery window. */
const PANES:Kind[]=['from-top-left','from-top-right','from-bottom-left','from-bottom-right'];

/** Four frosted glass tiles, two by two, ticking once a second while the page is visible. */
function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="or-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index} {...reveal(PANES[index])}><dd>{value}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function CopyButton({value,locale,label}:{value:string;locale:Locale;label?:string}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="or-copy" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:label||t.copy}</button><span className="or-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
/** The day in large wine script over a month | day | year band divided by fine rules. */
function DateBand({iso,locale,timeZone}:{iso:string;locale:Locale;timeZone:string}){
  const date=new Date(iso);if(Number.isNaN(date.getTime()))return null;
  const part=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone,...options}).format(date);
  return <div className="or-date-band" {...reveal('rise')}>
    <p className="or-script or-weekday">{part({weekday:'long'})}</p>
    <p className="or-date-row"><time dateTime={iso}><span>{part({month:'long'})}</span><span>{part({day:'numeric'})}</span><span>{part({year:'numeric'})}</span></time></p>
  </div>;
}

/** An event under a green lattice arbour: icon, title, time, venue, address, then the map link. */
function EventCard({id,config,locale}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <article className={`or-event or-event-${id}`} data-or-group>
    <Ornament name="or-trellis" className="or-event-trellis" motion={adorn('zoom')}/>
    <div className="or-event-card">
      <span className="or-event-icon" {...reveal('zoom')}><Icon name={id==='akad'?'rings':'glasses'}/></span>
      <h3 className="or-script" {...reveal('rise')}>{event.title||t[id]}</h3>
      {event.time&&<p className="or-event-time" {...reveal('rise')}>{event.time}</p>}
      <p className="or-venue" {...reveal('rise')}>{event.venue}</p>
      {event.address&&<p className="or-address" {...reveal('rise')}>{event.address}</p>}
      <div className="or-actions" {...reveal('rise')}>{maps&&<a className="or-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="or-button or-button-quiet" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
    </div>
    <Plant name="or-trellis-foot" className="or-event-foot or-event-foot-left" origin="0% 100%" motion={adorn('from-bottom-left')}/>
    <Plant name="or-leaf" className="or-event-foot or-event-foot-right" mirror beat={2} origin="100% 100%" motion={adorn('from-bottom-right')}/>
    <Butterfly tone={id==='akad'?'blue':'pink'} className="or-event-butterfly" motion={adorn('fade')}/>
  </article>;
}

/** Chapters one at a time: a round-topped photograph, then the chapter card with arrows, count and dots. */
function StoryBook({config,locale}:{config:InvitationConfig;locale:Locale}){
  const [current,setCurrent]=useState(0),t=getCopy(locale),chapters=config.loveStory,count=chapters.length;
  if(!count)return null;
  const go=(step:number)=>setCurrent(index=>(index+step+count)%count);
  return <div className="or-book" role="region" aria-roledescription={locale==='en'?'carousel':'korsel'} aria-label={t.lovestory} data-slide-interactive>
    {chapters.map((chapter,index)=><article className="or-page" key={index} data-active={index===current} aria-hidden={index!==current} aria-roledescription="slide" aria-label={`${index+1} / ${count}`}>
      <div className="or-page-photo"><Photo src={safeUrl(chapter.image,true)?chapter.image:undefined} alt={chapter.chapter} fallback={String(index+1)}/></div>
      <div className="or-page-card"><h3>{chapter.chapter}</h3>{chapter.year&&<p className="or-page-year">{chapter.year}</p>}<p>{chapter.description}</p>
        {count>1&&<div className="or-book-nav"><button type="button" className="or-arrow" aria-label={t.previous} onClick={()=>go(-1)}>‹</button><p className="or-count" aria-live="polite">{current+1} / {count}</p><button type="button" className="or-arrow" aria-label={t.next} onClick={()=>go(1)}>›</button></div>}
      </div>
    </article>)}
    {count>1&&<p className="or-dots" aria-hidden="true">{chapters.map((_,index)=><i key={index} data-active={index===current}/>)}</p>}
  </div>;
}

/** One photograph at a time in a round-cornered window, with a strip of thumbnails to jump between them. */
function Carousel({photos,openPhoto,locale,fallback}:{photos:{src:string;alt:string}[];openPhoto:(index:number,trigger:HTMLButtonElement)=>void;locale:Locale;fallback:string}){
  const track=useRef<HTMLDivElement>(null),thumbs=useRef<HTMLDivElement>(null),[current,setCurrent]=useState(0),t=getCopy(locale),en=locale==='en';
  const go=(index:number)=>{const node=track.current,slide=node?.children[Math.max(0,Math.min(photos.length-1,index))] as HTMLElement|undefined;if(node&&slide)node.scrollTo({left:slide.offsetLeft,behavior:'smooth'});};
  useEffect(()=>{const strip=thumbs.current,thumb=strip?.children[current] as HTMLElement|undefined;if(strip&&thumb)strip.scrollTo({left:thumb.offsetLeft-(strip.clientWidth-thumb.clientWidth)/2,behavior:'smooth'});},[current]);
  return <>
    <div className="or-carousel" ref={track} tabIndex={0} role="region" aria-label={en?'Swipe photo gallery':'Galeri foto yang dapat digeser'} onScroll={()=>{const node=track.current;if(node)setCurrent(Math.round(node.scrollLeft/Math.max(1,node.clientWidth)));}}
      onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();go(current+(event.key==='ArrowRight'?1:-1));}}}>
      {photos.map((photo,index)=><button type="button" key={`${photo.src}-${index}`} data-photo={index} data-active={index===current} className="or-slide" aria-label={`${en?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)}>
        <Photo src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} fallback={fallback}/>
      </button>)}
    </div>
    {photos.length>1&&<div className="or-thumbs" ref={thumbs} role="group" aria-label={en?'Choose a photo':'Pilih foto'}>
      {photos.map((photo,index)=><button type="button" key={`${photo.src}-thumb-${index}`} className="or-thumb" aria-label={`${en?'Show photo':'Tampilkan foto'} ${index+1}`} aria-current={index===current||undefined} onClick={()=>go(index)}><Photo src={photo.src} alt="" fallback={fallback}/></button>)}
    </div>}
    {photos.length>1&&<p className="sr-only" role="status">{current+1} / {photos.length}</p>}
  </>;
}

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,sectionIds=[]}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;animated?:boolean;sectionIds?:string[]}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,gallery=config.gallery,timeZone=c.timeZone||'Asia/Jakarta';
  const fallback=couple.bride.name.slice(0,1);
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.sectionPhotos?.cover?.[0]?.src||c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="or-sec or-greeting" data-or-group>
    <div className="or-oval">
      <Script>{c.greeting.heading||t.greeting}</Script>
      <p className="or-prose" {...reveal('rise')}>{c.greeting.text}</p>
      {couple.quote&&<blockquote {...reveal('rise')}>“{couple.quote}”</blockquote>}
    </div>
    {(['left','right'] as const).map(side=><div className={`or-oval-stems or-oval-stems-${side}`} aria-hidden="true" key={side}>
      <Plant name="or-stem-lily" className="or-oval-stem-1" mirror={side==='right'} origin={side==='left'?'0% 100%':'100% 100%'} motion={adorn('zoom')}/>
      <Plant name="or-stem-ranunculus" className="or-oval-stem-2" mirror={side==='right'} beat={1} motion={adorn('zoom')}/>
      <Plant name="or-stem-wild" className="or-oval-stem-3" mirror={side==='right'} beat={2} motion={adorn('zoom')}/>
    </div>)}
  </div>;
  if(id==='couple')return <div className="or-sec or-couple">
    <header data-or-group><Script>{t.couple}</Script><p className="or-lede" {...reveal('rise')}>{t.coupleIntro}</p></header>
    {[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram),side=index===0?'start':'end';return <article className={`or-person or-person-${side}`} key={side} data-or-group>
      <div className="or-person-stage">
        <Portrait shape="oval" src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} motion={reveal('zoom')}/>
        <Plant name="or-couple-spray" className="or-person-spray" mirror={index===1} origin={index===0?'100% 50%':'0% 50%'} motion={adorn(index===0?'right':'left')}/>
        <Butterfly tone={index===0?'pink':'blue'} className="or-person-butterfly" motion={adorn('fade')}/>
      </div>
      <p className="or-role" {...reveal('rise')}>{index===0?t.bride:t.groom}</p>
      <h3 className="or-script or-person-name" {...reveal('zoom')}>{person.fullName||person.name}</h3>
      <div className="or-parents" {...reveal('rise')}><p>{person.parents}</p>
        {ig&&<a className="or-ig" href={ig} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}</div>
      {index===0&&<p className="or-script or-separator" aria-hidden="true" {...reveal('zoom')}>&amp;</p>}
    </article>;})}
  </div>;
  if(id==='akad')return <>
    <div className="or-sec or-savedate" data-or-group>
      <Script>{t.saveDate}</Script>
      <Countdown date={c.weddingDate} locale={locale}/>
      {calendarUrl(c.events.akad,couple)&&<a className="or-button" href={calendarUrl(c.events.akad,couple)} target="_blank" rel="noopener noreferrer" {...reveal('rise')}>{t.calendar}</a>}
      <Plant name="or-stem-nerine" className="or-savedate-stem or-savedate-stem-left" origin="0% 100%" motion={adorn('zoom')}/>
      <Plant name="or-stem-wild" className="or-savedate-stem or-savedate-stem-right" mirror beat={1} origin="100% 100%" motion={adorn('zoom')}/>
      <Butterfly tone="pink" className="or-savedate-butterfly-1" motion={adorn('fade')}/>
      <Butterfly tone="blue" className="or-savedate-butterfly-2" motion={adorn('fade')}/>
    </div>
    <div className="or-sec or-agenda">
      <header data-or-group><Script>{t.weddingDay}</Script><DateBand iso={c.events.akad.startISO||c.weddingDate} locale={locale} timeZone={timeZone}/></header>
      <EventCard id="akad" config={c} locale={locale}/>
    </div>
  </>;
  if(id==='resepsi'){
    const solo=!sectionIds.includes('akad');
    return <div className={`or-sec or-agenda or-agenda-second${solo?' or-agenda-solo':''}`}>
      {solo&&<header data-or-group><Script>{t.weddingDay}</Script><DateBand iso={c.events.resepsi.startISO||c.weddingDate} locale={locale} timeZone={timeZone}/></header>}
      <EventCard id="resepsi" config={c} locale={locale}/>
    </div>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='gallery')return <div className="or-sec or-gallery" data-or-group>
    <Script>{t.gallery}</Script><p className="or-lede" {...reveal('rise')}>{t.galleryIntro}</p>
    <div className="or-gallery-stage">
      <div {...reveal('zoom')}><PhotoLightbox photos={gallery} locale={locale} prefix="or" renderGallery={({photos,openPhoto})=><Carousel photos={photos} openPhoto={openPhoto} locale={locale} fallback={fallback}/>}/></div>
      <Plant name="or-gallery-carnation" className="or-gallery-stem or-gallery-stem-left" origin="0% 100%" motion={adorn('zoom')}/>
      <Plant name="or-gallery-carnation" className="or-gallery-stem or-gallery-stem-right" mirror beat={1} origin="100% 100%" motion={adorn('zoom')}/>
      <Ornament name="or-gallery-rose" className="or-gallery-rose or-gallery-rose-left" motion={adorn('zoom')}/>
      <Ornament name="or-gallery-rose" className="or-gallery-rose or-gallery-rose-right" motion={adorn('zoom')}/>
    </div>
  </div>;
  if(id==='video')return <div className="or-sec or-video" data-or-group>
    <Script>{t.video}</Script>
    <div className="or-footage" {...reveal('zoom')}><Film src={videoUrl} poster={c.sectionPhotos?.video?.[0]?.src||c.gallery[0]?.src} locale={locale}/></div>
    <p className="or-caption" {...reveal('rise')}>{t.footage}</p>
  </div>;
  if(id==='lovestory')return <div className="or-sec or-story" data-or-group>
    <Script>{t.lovestory}</Script>
    <div className="or-story-stage">
      <div {...reveal('zoom')}><StoryBook config={c} locale={locale}/></div>
      <Plant name="or-stem-lily" className="or-story-stem or-story-stem-left" origin="0% 100%" motion={adorn('zoom')}/>
      <Plant name="or-stem-alstroemeria" className="or-story-stem or-story-stem-right" mirror beat={1} origin="100% 100%" motion={adorn('zoom')}/>
    </div>
  </div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={c.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="or-sec or-gift" data-or-group>
    <Script>{t.gift}</Script>
    <p className="or-lede" {...reveal('rise')}>{t.giftIntro}</p>
    {mode==='catalog'&&<p className="or-note" {...reveal('rise')}>{t.demoGift}</p>}
    {c.bankAccounts.map((account,index)=><section className="or-account" key={index} aria-label={account.bank} {...reveal('rise')}>
      <h3>{account.bank}</h3>
      <div><p className="or-account-label">{t.accountNumber}</p><p className="or-account-number">{account.number}</p><p className="or-account-label">{t.accountName}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></div>
    </section>)}
    {c.giftShipping&&<section className="or-shipping" aria-label={t.shipping} {...reveal('rise')}>
      <Ornament name="or-corner-blossom" className="or-shipping-corner or-shipping-corner-top"/><Ornament name="or-corner-blossom" className="or-shipping-corner or-shipping-corner-bottom"/>
      <h3 className="or-script">{t.shipping}</h3><p className="or-note">{t.shippingIntro}</p>
      <p className="or-shipping-name">{c.giftShipping.recipient}</p><p className="or-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p className="or-note">{c.giftShipping.notes}</p>}
      <CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale} label={t.copyAddress}/>
    </section>}
  </div>;
  if(id==='rundown')return <RundownSection config={c} locale={locale}/>;
  if(id==='turut')return <div className="or-sec or-inviting" data-or-group>
    <Script>{t.turut}</Script>
    {c.turutMengundang.map((person,index)=><div className="or-family" {...reveal('rise')} key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}
  </div>;
  if(id==='closing')return <>
    <div className="or-sec or-thanks" data-or-group>
      <Script>{c.closing.heading||t.closing}</Script>
      <p className="or-prose" {...reveal('rise')}>{c.closing.text}</p>
      <p className="or-signoff" {...reveal('rise')}><span>{locale==='en'?'With love,':'Dengan cinta,'}</span>{couple.bride.name} &amp; {couple.groom.name}</p>
    </div>
    <div className="or-sec or-finale" data-or-group>
      <div className="or-finale-copy">
        <p className="or-eyebrow" {...reveal('rise')}>{c.coverTitle||t.cover}</p>
        <p className="or-script or-finale-names" {...reveal('zoom')}><span>{couple.bride.name}</span><span className="or-amp">&amp;</span><span>{couple.groom.name}</span></p>
        {(couple.hashtag||c.closing.source)&&<p className="or-hashtag" {...reveal('rise')}>{couple.hashtag||c.closing.source}</p>}
        <p className="or-finale-date" {...reveal('rise')}>{formatDate(c.weddingDate,locale)}</p>
        <p className="or-finale-line" {...reveal('rise')}>{t.ending}</p>
      </div>
      <Pillars start={600} step={160}/>
      <FlowerBed start={400}/>
      <Butterfly tone="pink" className="or-finale-butterfly-1" motion={adorn('fade')}/>
      <Butterfly tone="blue" className="or-finale-butterfly-2" motion={adorn('fade')}/>
    </div>
    <footer className="or-brand" aria-label="Rimba Digital"><RimbaLogo/></footer>
  </>;
  return null;
}
