import {useEffect,useRef,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,instagramUrl,roman,safeUrl,weddingMonth} from '../lib/presentation.mjs';
import Photo from './Photo';
import {Butterfly,Crest,CutPhoto,Divider,Drawn,Icon,Ornament,Plant,ScallopPhoto,Script,ScrollCorners,Swan,adorn,reveal} from './Stationery';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import RundownSection from './sections/RundownSection';

/** Four cream tiles under the calendar card, ticking once a second while the page is visible. */
function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  return values&&<dl className="cf-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index} {...reveal('rise')}><dd>{value}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="cf-button cf-button-quiet" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="cf-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
/** The month of the wedding with its day ringed in rose, Monday first. */
function Calendar({date,locale,timeZone}:{date:string;locale:Locale;timeZone:string}){
  const month=weddingMonth(date,locale,timeZone);if(!month)return null;
  return <div className="cf-calendar" aria-label={locale==='en'?'Wedding calendar':'Kalender pernikahan'} {...reveal('rise')}>
    <p className="cf-calendar-month">{month.month}</p>
    <div className="cf-calendar-weekdays" aria-hidden="true">{month.weekdays.map((day:string)=><small key={day}>{day}</small>)}</div>
    <ol>{month.days.map((day,index)=><li key={day?.iso||index} aria-current={day?.selected?'date':undefined}>{day&&<time dateTime={day.iso}>{day.number}</time>}</li>)}</ol>
  </div>;
}
/** "Sabtu · 10 April 2027" in a soft pill under the agenda heading. */
function DatePill({iso,locale}:{iso:string;locale:Locale}){
  const date=new Date(iso);if(Number.isNaN(date.getTime()))return null;
  const text=new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone:'Asia/Jakarta',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(date);
  return <p className="cf-date-pill" {...reveal('rise')}>{text}</p>;
}

/** An event card under a flowering gazebo arch: icon, title, time, venue, then the map and calendar links. */
function EventCard({id,config,locale}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <article className={`cf-event cf-event-${id}`} data-cf-group>
    <div className="cf-event-arch" aria-hidden="true">
      <Ornament name="cf-gazebo" className="cf-event-gazebo" motion={adorn('bloom')}/>
    </div>
    <div className="cf-event-card">
      <span className="cf-event-icon" {...reveal('bloom')}><Icon name={id==='akad'?'rings':'carriage'}/></span>
      <h3 className="cf-script" {...reveal('rise')}>{event.title||t[id]}</h3>
      {event.time&&<p className="cf-event-time" {...reveal('rise')}>{event.time}</p>}
      <span className="cf-rule" aria-hidden="true"/>
      <p className="cf-venue" {...reveal('rise')}>{event.venue}</p>
      {event.address&&<p className="cf-address" {...reveal('rise')}>{event.address}</p>}
      <div className="cf-actions" {...reveal('rise')}>{maps&&<a className="cf-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="cf-button cf-button-quiet" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
    </div>
    <Plant name="cf-peony" className="cf-event-peony" lean="soft" motion={adorn('left')}/>
    <Plant name="cf-leaf-sprig" className="cf-event-leaf" lean="right" beat={2} origin="100% 100%" motion={adorn('right')}/>
  </article>;
}

/** Chapters as pages of a storybook: one photograph in rococo corners at a time, fading 600ms between pages. */
function StoryBook({config,locale}:{config:InvitationConfig;locale:Locale}){
  const [current,setCurrent]=useState(0),t=getCopy(locale),chapters=config.loveStory,count=chapters.length;
  if(!count)return null;
  const go=(step:number)=>setCurrent(index=>(index+step+count)%count);
  return <div className="cf-book" role="region" aria-roledescription={locale==='en'?'carousel':'korsel'} aria-label={t.lovestory} data-slide-interactive>
    {chapters.map((chapter,index)=><article className="cf-page" key={index} data-active={index===current} aria-hidden={index!==current} aria-roledescription="slide" aria-label={`${t.chapter} ${roman(index)}`}>
      <div className="cf-page-photo"><Photo src={safeUrl(chapter.image,true)?chapter.image:undefined} alt={chapter.chapter} fallback={roman(index)}/>
        <Drawn name="cf-rococo-corner" className="cf-page-corner cf-page-corner-start"/><Drawn name="cf-rococo-corner" className="cf-page-corner cf-page-corner-end"/></div>
      <div className="cf-page-card">{chapter.year&&<p className="cf-page-year">{t.chapter} {roman(index)} · {chapter.year}</p>}<h3 className="cf-script">{chapter.chapter}</h3><p>{chapter.description}</p></div>
    </article>)}
    {count>1&&<div className="cf-book-nav"><button type="button" className="cf-arrow" aria-label={t.previous} onClick={()=>go(-1)}>‹</button><p className="cf-dots" aria-live="polite"><span className="sr-only">{`${current+1} / ${count}`}</span>{chapters.map((_,index)=><i key={index} aria-hidden="true" data-active={index===current}/>)}</p><button type="button" className="cf-arrow" aria-label={t.next} onClick={()=>go(1)}>›</button></div>}
  </div>;
}

/** A centred carousel under a flower arch: the photo in view stands tall, its neighbours step back. */
function Carousel({photos,openPhoto,locale,fallback}:{photos:{src:string;alt:string}[];openPhoto:(index:number,trigger:HTMLButtonElement)=>void;locale:Locale;fallback:string}){
  const track=useRef<HTMLDivElement>(null),[current,setCurrent]=useState(0),t=getCopy(locale),en=locale==='en';
  const go=(index:number)=>{const node=track.current,slide=node?.children[Math.max(0,Math.min(photos.length-1,index))] as HTMLElement|undefined;if(node&&slide)node.scrollTo({left:slide.offsetLeft-(node.clientWidth-slide.clientWidth)/2,behavior:'smooth'});};
  return <>
    <div className="cf-carousel" ref={track} tabIndex={0} role="region" aria-label={en?'Swipe photo gallery':'Galeri foto yang dapat digeser'} onScroll={()=>{const node=track.current;if(!node)return;const slides=[...node.children] as HTMLElement[],middle=node.scrollLeft+node.clientWidth/2;
      setCurrent(slides.reduce((best,slide,index)=>Math.abs(slide.offsetLeft+slide.clientWidth/2-middle)<Math.abs(slides[best].offsetLeft+slides[best].clientWidth/2-middle)?index:best,0));}}
      onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();go(current+(event.key==='ArrowRight'?1:-1));}}}>
      {photos.map((photo,index)=><button type="button" key={`${photo.src}-${index}`} data-photo={index} data-active={index===current} className="cf-slide" aria-label={`${en?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)}>
        <Photo src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} fallback={fallback}/>
      </button>)}
    </div>
    {photos.length>1&&<div className="cf-book-nav"><button type="button" className="cf-arrow" aria-label={en?'Previous photo':'Foto sebelumnya'} disabled={current===0} onClick={()=>go(current-1)}>‹</button><p className="cf-count" role="status">{current+1} / {photos.length}</p><button type="button" className="cf-arrow" aria-label={en?'Next photo':'Foto berikutnya'} disabled={current>=photos.length-1} onClick={()=>go(current+1)}>›</button></div>}
  </>;
}

/** Wildflower bunches that rise at the foot of the opening and the finale, stems arriving inside-out. */
function Meadow({side,tulips=false}:{side:'left'|'right';tulips?:boolean}){
  const lean=side==='left'?'left':'right',edge=side==='left'?'0% 100%':'100% 100%';
  return <div className={`cf-meadow cf-meadow-${side}`} aria-hidden="true">
    <Plant name={side==='left'?'cf-stem-delphinium':'cf-stem-iris'} className="cf-meadow-1" lean={lean} motion={adorn('rise')}/>
    <Plant name={side==='left'?'cf-stem-foxglove':'cf-stem-lavender'} className="cf-meadow-2" lean={lean} beat={1} motion={adorn('rise')}/>
    <Plant name={side==='left'?'cf-stem-cosmos':'cf-hollyhock'} className="cf-meadow-3" lean={lean} beat={2} motion={adorn('rise')}/>
    <Plant name={side==='left'?'cf-bouquet-left':'cf-bouquet-right'} className="cf-meadow-4" lean="soft" beat={3} origin={edge} motion={adorn(side)}/>
    {tulips&&<Plant name="cf-tulips" className="cf-meadow-5" lean="soft" beat={4} motion={adorn('rise')}/>}
  </div>;
}

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,sectionIds=[]}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;animated?:boolean;sectionIds?:string[]}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,gallery=config.gallery;
  const fallback=couple.bride.name.slice(0,1);
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.sectionPhotos?.cover?.[0]?.src||c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="cf-sec cf-greeting" data-tone="cream" data-cf-group data-cf-order="ornaments-first">
    <div className="cf-stage">
      <Drawn name="cf-curtain" className="cf-curtain cf-curtain-left" motion={adorn('left')}/>
      <Drawn name="cf-curtain" className="cf-curtain cf-curtain-right" motion={adorn('right')}/>
      <Drawn name="cf-valance" className="cf-valance" motion={adorn('fall')}/>
      <div className="cf-stage-copy">
        <Script>{c.greeting.heading||t.greeting}</Script>
        <p className="cf-prose" {...reveal('rise')}>{c.greeting.text}</p>
        {couple.quote&&<blockquote {...reveal('rise')}>“{couple.quote}”</blockquote>}
      </div>
      <div className="cf-stage-foot" aria-hidden="true">
        <Swan pose={1} className="cf-stage-swan cf-stage-swan-left" motion={adorn('left')}/>
        <Swan pose={2} className="cf-stage-swan cf-stage-swan-right" motion={adorn('right')}/>
        <Plant name="cf-garland-peony" className="cf-stage-bed" lean="soft" motion={adorn('rise')}/>
      </div>
    </div>
  </div>;
  if(id==='couple')return <div className="cf-sec cf-couple" data-tone="cream">
    <header className="cf-couple-head" data-cf-group>
      <Ornament name="cf-rose-garland" className="cf-couple-garland" motion={adorn('garland')}/>
      <Script>{t.couple}</Script><p className="cf-lede" {...reveal('rise')}>{t.coupleIntro}</p>
    </header>
    {[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram),side=index===0?'start':'end';return <article className={`cf-person cf-person-${side}`} key={side} data-cf-group>
      <div className="cf-person-stage">
        <ScallopPhoto src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} motion={reveal('bloom')}/>
        <Plant name="cf-garland-blossom" className="cf-person-branch" lean={index===0?'right':'left'} origin={index===0?'0% 50%':'100% 50%'} motion={adorn(index===0?'right':'left')}/>
        <Plant name="cf-peony" className="cf-person-peony" lean="soft" beat={1} motion={adorn('bloom')}/>
        <Plant name="cf-leaf-sprig" className="cf-person-leaf" lean={index===0?'left':'right'} beat={2} motion={adorn('rise')}/>
        <Butterfly tone={index===0?'pink':'lilac'} className="cf-person-butterfly" motion={adorn('fall')}/>
      </div>
      <p className="cf-role" {...reveal('rise')}>{index===0?t.bride:t.groom}</p>
      <h3 className="cf-script cf-person-name" {...reveal('rise')}>{person.fullName||person.name}</h3>
      <Divider motion={reveal('fade')}/>
      <div className="cf-parents" {...reveal('rise')}><p>{person.parents}</p>
        {ig&&<a className="cf-ig" href={ig} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}</div>
      {index===0&&<p className="cf-script cf-separator" aria-hidden="true" {...reveal('bloom')}>&amp;</p>}
    </article>;})}
  </div>;
  if(id==='akad')return <>
    <div className="cf-sec cf-savedate" data-tone="sage" data-pattern="crowns">
      <div className="cf-calendar-wrap" data-cf-group>
        <div className="cf-calendar-card">
          <Drawn name="cf-castle" className="cf-calendar-castle" motion={adorn('fade')}/>
          <ScrollCorners/>
          <Drawn name="cf-crest" className="cf-calendar-crown" motion={adorn('fall')}/>
          <Script>{t.saveDate}</Script>
          <Calendar date={c.weddingDate} locale={locale} timeZone={c.timeZone||'Asia/Jakarta'}/>
        </div>
        <Plant name="cf-bouquet-left" className="cf-calendar-bouquet cf-calendar-bouquet-left" lean="soft" origin="0% 100%" motion={adorn('left')}/>
        <Plant name="cf-bouquet-right" className="cf-calendar-bouquet cf-calendar-bouquet-right" lean="soft" beat={2} origin="100% 100%" motion={adorn('right')}/>
      </div>
      <div data-cf-group><Countdown date={c.weddingDate} locale={locale}/>
        {calendarUrl(c.events.akad,couple)&&<a className="cf-button" href={calendarUrl(c.events.akad,couple)} target="_blank" rel="noopener noreferrer" {...reveal('rise')}>{t.calendar}</a>}</div>
    </div>
    <div className="cf-sec cf-agenda" data-tone="cream">
      <header className="cf-agenda-head" data-cf-group>
        <Plant name="cf-willow" className="cf-canopy cf-canopy-left" lean="left" origin="0% 0%" motion={adorn('fall')}/>
        <Plant name="cf-hanging-blossom" className="cf-canopy cf-canopy-middle" lean="soft" beat={1} origin="50% 0%" motion={adorn('fall')}/>
        <Plant name="cf-willow" className="cf-canopy cf-canopy-right" lean="right" beat={2} origin="100% 0%" motion={adorn('fall')}/>
        <Script>{t.weddingDay}</Script>
        <DatePill iso={c.events.akad.startISO||c.weddingDate} locale={locale}/>
      </header>
      <EventCard id="akad" config={c} locale={locale}/>
    </div>
  </>;
  if(id==='resepsi'){
    const solo=!sectionIds.includes('akad');
    return <div className={`cf-sec cf-agenda cf-agenda-second${solo?' cf-agenda-solo':''}`} data-tone="cream">
      {solo&&<header className="cf-agenda-head" data-cf-group><Script>{t.weddingDay}</Script><DatePill iso={c.events.resepsi.startISO||c.weddingDate} locale={locale}/></header>}
      <EventCard id="resepsi" config={c} locale={locale}/>
    </div>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='gallery')return <div className="cf-sec cf-gallery" data-tone="sage" data-cf-group data-cf-order="ornaments-first">
    <Script>{t.gallery}</Script><p className="cf-lede" {...reveal('rise')}>{t.galleryIntro}</p>
    <div className="cf-gallery-stage">
      <Ornament name="cf-rose-garland" className="cf-gallery-arch" motion={adorn('garland')}/>
      <Ornament name="cf-ribbon-bow" className="cf-gallery-bow" motion={adorn('fall')}/>
      <div {...reveal('bloom')}><PhotoLightbox photos={gallery} locale={locale} prefix="cf" renderGallery={({photos,openPhoto})=><Carousel photos={photos} openPhoto={openPhoto} locale={locale} fallback={fallback}/>}/></div>
    </div>
  </div>;
  if(id==='video')return <div className="cf-sec cf-video" data-tone="cream" data-cf-group>
    <Script>{t.video}</Script>
    <p className="cf-lede" {...reveal('rise')}>{t.footageIntro}</p>
    <div className="cf-footage" {...reveal('bloom')}><Film src={videoUrl} poster={c.sectionPhotos?.video?.[0]?.src||c.gallery[0]?.src} locale={locale}/></div>
    <p className="cf-caption" {...reveal('rise')}>{t.footage}</p>
    <Plant name="cf-rose-corner" className="cf-video-rose" lean="soft" origin="0% 100%" motion={adorn('left')}/>
  </div>;
  if(id==='lovestory')return <div className="cf-sec cf-story" data-tone="cream" data-cf-group data-cf-order="ornaments-first">
    <Plant name="cf-climbing-rose" className="cf-story-rose" lean="soft" origin="0% 100%" motion={adorn('left')}/>
    <Script>{t.lovestory}</Script>
    <div {...reveal('bloom')}><StoryBook config={c} locale={locale}/></div>
  </div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={c.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="cf-sec cf-gift" data-tone="sage" data-pattern="crowns">
    <div className="cf-gift-card" data-cf-group>
      <Drawn name="cf-castle" className="cf-gift-castle" motion={adorn('fade')}/>
      <Plant name="cf-bluebell" className="cf-gift-bluebell" lean="right" origin="100% 100%" motion={adorn('right')}/>
      <Plant name="cf-rose" className="cf-gift-rose" lean="soft" beat={1} motion={adorn('bloom')}/>
      <Script>{t.gift}</Script>
      <p className="cf-lede" {...reveal('rise')}>{t.giftIntro}</p>
      {mode==='catalog'&&<p className="cf-note" {...reveal('rise')}>{t.demoGift}</p>}
      <div className="cf-accounts" {...reveal('rise')}>
        {c.bankAccounts.map((account,index)=><details className="cf-account" key={index}><summary><span>{account.bank}</span><small>{t.account}</small></summary><div><p className="cf-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></div></details>)}
        {c.giftShipping&&<details className="cf-account cf-shipping"><summary><span>{t.shipping}</span><small>{c.giftShipping.recipient}</small></summary><div><p>{c.giftShipping.recipient}</p><p className="cf-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p>{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></div></details>}
      </div>
    </div>
  </div>;
  if(id==='rundown')return <RundownSection config={c} locale={locale}/>;
  if(id==='turut')return <div className="cf-sec cf-inviting" data-tone="cream" data-cf-group>
    <Script>{t.turut}</Script><Divider/>
    {c.turutMengundang.map((person,index)=><div className="cf-family" {...reveal('rise')} key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}
  </div>;
  if(id==='closing')return <>
    <div className="cf-sec cf-thanks" data-tone="cream" data-cf-group>
      <Drawn name="cf-satin" className="cf-satin cf-satin-left" motion={adorn('left')}/>
      <Drawn name="cf-satin" className="cf-satin cf-satin-right" motion={adorn('right')}/>
      <Plant name="cf-garland-blossom" className="cf-thanks-branch" lean="soft" origin="50% 0%" motion={adorn('fall')}/>
      <div className="cf-thanks-note">
        <h2 className="cf-script" {...reveal('rise')}>{c.closing.heading||t.closing}</h2>
        <p className="cf-prose" {...reveal('rise')}>{c.closing.text}</p>
        <p className="cf-signoff" {...reveal('rise')}><span>{locale==='en'?'With love,':'Dengan cinta,'}</span>{couple.bride.name} &amp; {couple.groom.name}</p>
      </div>
      <div className="cf-thanks-bed" aria-hidden="true">
        <Plant name="cf-rose" className="cf-thanks-rose" lean="soft" motion={adorn('left')}/>
        <Plant name="cf-peony-cluster" className="cf-thanks-peony" lean="soft" beat={2} motion={adorn('right')}/>
      </div>
    </div>
    <div className="cf-sec cf-finale" data-tone="sage" data-cf-group>
      <span className="cf-frame-lines" aria-hidden="true">{[0,1,2,3].map(index=><Drawn key={index} name="cf-corner" className={`cf-line-corner cf-line-corner-${index}`} motion={adorn('fade')}/>)}</span>
      <Crest first={couple.bride.name} second={couple.groom.name} className="cf-finale-crest" motion={reveal('fall')}/>
      <CutPhoto src={c.sectionPhotos?.closing?.[0]?.src||c.gallery[0]?.src} alt={`${couple.bride.name} & ${couple.groom.name}`} fallback={fallback} motion={reveal('rise')}/>
      <p className="cf-script cf-finale-names" {...reveal('rise')}><span>{couple.bride.name}</span><span className="cf-amp">&amp;</span><span>{couple.groom.name}</span></p>
      <p className="cf-finale-line" {...reveal('rise')}>{t.ending}</p>
      {(couple.hashtag||c.closing.source)&&<p className="cf-hashtag" {...reveal('rise')}>{couple.hashtag||c.closing.source}</p>}
      <Meadow side="left" tulips/><Meadow side="right"/>
      <Butterfly tone="pink" className="cf-finale-butterfly-1" motion={adorn('fall')}/>
      <Butterfly tone="lilac" className="cf-finale-butterfly-2" motion={adorn('fall')}/>
    </div>
    <footer className="cf-brand" aria-label="Rimba Digital"><RimbaLogo/></footer>
  </>;
  return null;
}
