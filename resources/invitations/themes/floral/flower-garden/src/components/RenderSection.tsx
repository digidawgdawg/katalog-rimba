import {useEffect,useRef,useState} from 'react';
import PhotoLightbox from '../../../../../_shared/components/PhotoLightbox';
import RimbaLogo from '../../../../../_shared/components/RimbaLogo';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {InvitationConfig,Locale,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {calendarUrl,countdown,instagramUrl,roman,safeUrl} from '../lib/presentation.mjs';
import Photo from './Photo';
import {Bird,Butterfly,FiligreePhoto,FlowerBed,GardenScene,Hummingbird,Ornament,OvalPhoto,Plant,Ribbon,Script,aos} from './Stationery';
import {Film} from './Media';
import CoverSection from './sections/CoverSection';
import RSVPSection from './sections/RSVPSection';
import DressCodeSection from './sections/DressCodeSection';
import RundownSection from './sections/RundownSection';

/** Save the date: four frosted tiles in a square, each arriving from its own corner, 100ms apart. */
function Countdown({date,locale}:{date:string;locale:Locale}){
  const [values,setValues]=useState<number[]|null>(()=>countdown(date));const t=getCopy(locale);
  useEffect(()=>{const update=()=>setValues(countdown(date));update();const id=setInterval(()=>{if(!document.hidden)update();},1000);return()=>clearInterval(id);},[date]);
  const kinds=['fade-down-right','fade-down-left','fade-up-right','fade-up-left'] as const;
  return values&&<dl className="fg-countdown" aria-label={locale==='en'?'Wedding countdown':'Hitung mundur pernikahan'}>{values.map((value,index)=><div key={index} {...aos(kinds[index],1000,200+index*100)}><dd>{value}</dd><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt></div>)}</dl>;
}
function CopyButton({value,locale}:{value:string;locale:Locale}){
  const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');const t=getCopy(locale);
  useEffect(()=>{if(state==='idle')return;const id=setTimeout(()=>setState('idle'),4000);return()=>clearTimeout(id);},[state]);
  return <><button type="button" className="fg-button" onClick={async()=>{try{await navigator.clipboard.writeText(value);setState('copied');}catch{setState('failed');}}}>{state==='copied'?t.copied:t.copy}</button><span className="fg-feedback" role="status">{state==='failed'?t.copyFailed:''}</span></>;
}
/** "Saturday" over "April | 11 | 2026", the reference's agenda date. */
function DateLine({iso,locale}:{iso:string;locale:Locale}){
  const date=new Date(iso);if(Number.isNaN(date.getTime()))return null;
  const part=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale==='en'?'en-GB':'id-ID',{timeZone:'Asia/Jakarta',...options}).format(date);
  return <div className="fg-dateline"><p className="fg-script fg-weekday" {...aos('fade-up',1000)}>{part({weekday:'long'})}</p><p className="fg-datebar" {...aos('fade-up',1000)}><span>{part({month:'long'})}</span><span>{part({day:'numeric'})}</span><span>{part({year:'numeric'})}</span></p></div>;
}
/** Wedding rings drawn in one line, the reference's event icon. */
const Rings=()=><svg className="fg-rings" viewBox="0 0 64 48" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="24" cy="29" r="14"/><circle cx="40" cy="29" r="14"/><path d="M36 7l4-5 4 5-4 4z"/></svg>;

/**
 * The event card from the reference agenda: a tall gilt card (zoom-out 2000) holding a small
 * landscape — mountains (zoom-out-up 1900/1000), meadow (zoom-out 1900/900), slender trees from the
 * side (fade-left 2400/1700) — with flowers climbing both edges and a hummingbird at the crown.
 */
function EventCard({id,config,locale}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),event=config.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <article className={`fg-event fg-event-${id}`}>
    <Ornament name="fg-frame-event" className="fg-event-card" motion={aos('zoom-out',2000)}/>
    <div className="fg-event-land" aria-hidden="true">
      <Ornament name="fg-mountains" className="fg-event-mountains" motion={aos('zoom-out-up',1900,1000)}/>
      <Ornament name="fg-grass" className="fg-event-meadow" motion={aos('zoom-out',1900,900)}/>
      <Plant name="fg-tree-saplings" className="fg-event-tree fg-event-tree-left" sway={5} motion={aos('fade-left',2400,1700)}/>
      <Plant name="fg-tree-cypress" className="fg-event-tree fg-event-tree-right" sway={6} motion={aos('fade-left',2400,1700)}/>
      <Ornament name="fg-hedge" className="fg-event-hedge" motion={aos('fade-up',1200,900)}/>
    </div>
    <div className="fg-event-edge fg-event-edge-left" aria-hidden="true">
      <Plant name="fg-stem-foxglove" className="fg-edge-1" sway={5} motion={aos('fade-right',2000,1400)}/>
      <Plant name="fg-stem-delphinium" className="fg-edge-2" sway={4} motion={aos('fade-right',1800,800)}/>
      <Plant name="fg-bouquet-left" className="fg-edge-3" sway={6} motion={aos('zoom-in-right',1800,700)}/>
    </div>
    <div className="fg-event-edge fg-event-edge-right" aria-hidden="true">
      <Plant name="fg-stem-iris" className="fg-edge-1" sway={5} motion={aos('fade-left',1900,1100)}/>
      <Plant name="fg-stem-cosmos" className="fg-edge-2" sway={4} motion={aos('fade-left',1900,1100)}/>
      <Plant name="fg-bouquet-right" className="fg-edge-3" sway={6} motion={aos('zoom-in-left',1700,500)}/>
    </div>
    <Hummingbird className="fg-event-hummingbird" motion={aos('zoom-in',1200,900)}/>
    <div className="fg-event-copy">
      <span {...aos('zoom-in',1200,100)}><Rings/></span>
      <h3 className="fg-script" {...aos('zoom-in',1000,400)}>{event.title||t[id]}</h3>
      {event.time&&<p className="fg-event-time" {...aos('zoom-in',1000,400)}>{event.time}</p>}
      <p className="fg-venue" {...aos('fade-up',1000,400)}>{event.venue}</p>
      {event.address&&<p className="fg-address" {...aos('fade-up',1000,400)}>{event.address}</p>}
      <div className="fg-actions" {...aos('fade-up',1000,400)}>{maps&&<a className="fg-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="fg-text-button" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
    </div>
  </article>;
}

/** Love-story chapters on a swipe track: a photograph in the gold filigree frame, title and note, with page dots. */
function StoryTrack({config,locale}:{config:InvitationConfig;locale:Locale}){
  const track=useRef<HTMLDivElement>(null),[current,setCurrent]=useState(0),t=getCopy(locale),chapters=config.loveStory;
  return <><div className="fg-story-track" ref={track} tabIndex={0} role="region" aria-label={t.lovestory} data-slide-interactive onScroll={()=>{const node=track.current;if(!node)return;setCurrent(Math.round(node.scrollLeft/Math.max(1,node.clientWidth)));}}>
    {chapters.map((chapter,index)=><article className="fg-chapter" key={index} aria-roledescription="slide" aria-label={`${t.chapter} ${roman(index)}`}>
      <FiligreePhoto src={safeUrl(chapter.image,true)?chapter.image:undefined} alt={chapter.chapter} fallback={roman(index)}/>
      {chapter.year&&<p className="fg-story-year">{chapter.year}</p>}
      <h3>{chapter.chapter}</h3><p>{chapter.description}</p>
    </article>)}
  </div>{chapters.length>1&&<p className="fg-dots" aria-hidden="true">{chapters.map((_,index)=><i key={index} data-active={index===current}/>)}</p>}</>;
}

/** Gallery rhythm after the reference: one wide photograph, then pairs and a tall portrait. */
const SPANS=['wide','half','half','tall','half','half','wide','half','half'] as const;

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,sectionIds=[]}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;animated?:boolean;sectionIds?:string[]}){
  const c=withSectionPhotos(config,id),t=getCopy(locale),couple=c.couple,gallery=config.gallery;
  const fallback=couple.bride.name.slice(0,1);
  if(id==='cover')return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} guest={guest} locale={locale} heroSrc={c.sectionPhotos?.cover?.[0]?.src||c.gallery[0]?.src||couple.bride.photo}/>;
  if(id==='greeting')return <div className="fg-sec fg-greeting">
    <div className="fg-quote">
      <Ornament name="fg-frame-quote" className="fg-quote-frame" motion={aos('zoom-in',1500)}/>
      <div className="fg-quote-copy">
        <h2 className="fg-script" {...aos('zoom-in',1000,300)}>{c.greeting.heading}</h2>
        <p className="fg-prose" {...aos('fade-up',1000,400)}>{c.greeting.text}</p>
        {couple.quote&&<blockquote {...aos('fade-up',1000,600)}>“{couple.quote}”</blockquote>}
      </div>
    </div>
    <FlowerBed/>
  </div>;
  if(id==='couple')return <div className="fg-sec fg-couple"><Script>{t.couple}</Script><p className="fg-lede" {...aos('fade-up',1000)}>{t.coupleIntro}</p>
    {[couple.bride,couple.groom].map((person,index)=>{const ig=instagramUrl(person.instagram),side=index===0?'start':'end';return <article className={`fg-person fg-person-${side}`} key={side}>
      <h3 className="fg-script fg-person-name" {...aos('fade-up',1000)}>{person.fullName||person.name}</h3>
      <div className="fg-person-stage">
        <Ornament name="fg-tree-faded" className="fg-person-faded" motion={aos('zoom-in-up',1700,1900)}/>
        <Plant name="fg-tree-blossom" className="fg-person-blossom" sway={7} motion={aos('zoom-in-up',1700,1900)}/>
        <Ornament name="fg-garland-blossom" className="fg-person-crown" motion={aos('zoom-in-down',2300,2100)}/>
        <Plant name="fg-stem-foxglove" className="fg-person-stem fg-person-stem-left" sway={4} motion={aos('zoom-in-right',1900,1700)}/>
        <Plant name="fg-stem-iris" className="fg-person-stem fg-person-stem-right" sway={5} motion={aos('zoom-in-left',2100,2000)}/>
        <OvalPhoto src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)} motion={aos('zoom-out',1000)}/>
        <Plant name="fg-bouquet-left" className="fg-person-bouquet fg-person-bouquet-left" sway={4} origin="20% 100%" motion={aos('zoom-in-up',1500,900)}/>
        <Plant name="fg-bouquet-right" className="fg-person-bouquet fg-person-bouquet-right" sway={5} origin="80% 100%" motion={aos('zoom-in-up',2200,1400)}/>
        <Plant name="fg-tulips" className="fg-person-tulips" sway={6} motion={aos('zoom-in-right',2100,1200)}/>
        <Plant name="fg-peony" className="fg-person-peony" sway={7} motion={aos('zoom-in',1200,600)}/>
        <Butterfly tone={index===0?'pink':'lilac'} className="fg-person-butterfly" motion={aos('zoom-in-up',1700,1900)}/>
      </div>
      <p className="fg-parents" {...aos('fade-up',1000)}>{person.parents}</p>
      {ig&&<a className="fg-ig" href={ig} target="_blank" rel="noopener noreferrer" {...aos('fade-up',1000)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>@{new URL(ig).pathname.split('/').filter(Boolean)[0]}</a>}
      {index===0&&<p className="fg-script fg-separator" aria-hidden="true" {...aos('zoom-in',1500)}>&amp;</p>}
    </article>;})}
  </div>;
  if(id==='akad')return <>
    <div className="fg-sec fg-savedate">
      <Plant name="fg-tree-cypress" className="fg-savedate-tree fg-savedate-tree-left" sway={6} motion={aos('fade-right',1400,800)}/>
      <Plant name="fg-tree-saplings" className="fg-savedate-tree fg-savedate-tree-right" sway={5} motion={aos('fade-left',1400,800)}/>
      <Hummingbird className="fg-savedate-hummingbird" motion={aos('zoom-in',1500,1200)}/>
      <Script className="fg-savedate-title">{t.saveDate}</Script>
      <Countdown date={c.weddingDate} locale={locale}/>
      {calendarUrl(c.events.akad,couple)&&<a className="fg-button" href={calendarUrl(c.events.akad,couple)} target="_blank" rel="noopener noreferrer" {...aos('fade-up',1000,500)}>{t.calendar}</a>}
      <div className="fg-savedate-garden" aria-hidden="true">
        <Ornament name="fg-hedge" className="fg-savedate-hedge" motion={aos('fade-up',900,500)}/>
        <Ornament name="fg-gazebo" className="fg-savedate-gazebo" motion={aos('fade-up',1300,600)}/>
        <Plant name="fg-hollyhock" className="fg-savedate-flower fg-savedate-flower-1" sway={6} motion={aos('fade-up',1500,1100)}/>
        <Plant name="fg-peony-cluster" className="fg-savedate-flower fg-savedate-flower-2" sway={5} motion={aos('fade-up',1500,1200)}/>
        <Plant name="fg-stem-delphinium" className="fg-savedate-flower fg-savedate-flower-3" sway={4} motion={aos('fade-up',1400,800)}/>
        <Plant name="fg-stem-foxglove" className="fg-savedate-flower fg-savedate-flower-4" sway={5} motion={aos('fade-up',1400,800)}/>
        <Plant name="fg-tulips" className="fg-savedate-flower fg-savedate-flower-5" sway={6} motion={aos('fade-up',1400,800)}/>
        <Butterfly tone="lilac" className="fg-savedate-butterfly" motion={aos('zoom-in',1500,1200)}/>
      </div>
    </div>
    <div className="fg-sec fg-agenda">
      <Script className="fg-agenda-title" motion={aos('zoom-in',1500)}>{t.weddingDay}</Script>
      <DateLine iso={c.events.akad.startISO||c.weddingDate} locale={locale}/>
      <EventCard id="akad" config={c} locale={locale}/>
    </div>
  </>;
  if(id==='resepsi'){
    const solo=!sectionIds.includes('akad');
    return <div className={`fg-sec fg-agenda fg-agenda-second${solo?' fg-agenda-solo':''}`}>
      {solo&&<><Script className="fg-agenda-title" motion={aos('zoom-in',1500)}>{t.weddingDay}</Script><DateLine iso={c.events.resepsi.startISO||c.weddingDate} locale={locale}/></>}
      <EventCard id="resepsi" config={c} locale={locale}/>
    </div>;
  }
  if(id==='dresscode')return <DressCodeSection config={c} locale={locale}/>;
  if(id==='gallery')return <div className="fg-sec fg-gallery">
    <Plant name="fg-bouquet-left" className="fg-gallery-corner fg-gallery-corner-left" sway={5} origin="0 0" motion={aos('zoom-in-up',1200,800)}/>
    <Plant name="fg-bouquet-right" className="fg-gallery-corner fg-gallery-corner-right" sway={5} origin="100% 0" motion={aos('zoom-in-up',1200,800)}/>
    <Script motion={aos('fade-up',1000)}>{t.gallery}</Script>
    <PhotoLightbox photos={gallery} locale={locale} prefix="fg" showNavigation={false} renderGallery={({photos,openPhoto})=><div className="fg-collage">
      {photos.map((photo,index)=><button type="button" key={`${photo.src}-${index}`} data-photo={index} className={`fg-gallery-photo fg-span-${SPANS[index%SPANS.length]}`} aria-label={`${locale==='en'?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)} {...aos('zoom-in',1000,(index%2)*120)}>
        <Photo src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} fallback={fallback}/>
      </button>)}
    </div>}/>
  </div>;
  if(id==='video')return <div className="fg-sec fg-video">
    <Script motion={aos('zoom-out-up',1000)}>{t.video}</Script>
    <p className="fg-lede" {...aos('fade-up',1000)}>{t.footageIntro}</p>
    <div className="fg-footage">
      <Plant name="fg-stem-foxglove" className="fg-footage-stem fg-footage-stem-left" sway={5}/>
      <Plant name="fg-peony-cluster" className="fg-footage-flower fg-footage-flower-left" sway={6}/>
      <Plant name="fg-stem-iris" className="fg-footage-stem fg-footage-stem-right" sway={5}/>
      <Plant name="fg-peony-cluster" className="fg-footage-flower fg-footage-flower-right" sway={6}/>
      <div className="fg-footage-box" {...aos('zoom-in',1000)}><Film src={videoUrl} poster={c.sectionPhotos?.video?.[0]?.src||c.gallery[0]?.src} locale={locale}/></div>
    </div>
    <p className="fg-footage-caption" {...aos('fade-up',1000)}>{t.footage}</p>
  </div>;
  if(id==='lovestory')return <div className="fg-sec fg-story">
    <Plant name="fg-leaf-sprig" className="fg-story-vine fg-story-vine-left" sway={4} origin="0 0" motion={aos('zoom-in',800,800)}/>
    <Plant name="fg-leaf-sprig" className="fg-story-vine fg-story-vine-right" sway={4} origin="100% 0" motion={aos('zoom-in',800,800)}/>
    <Script motion={aos('zoom-in',1000)}>{t.lovestory}</Script>
    <div {...aos('zoom-in',1000)}><StoryTrack config={c} locale={locale}/></div>
    <FlowerBed className="fg-story-bed" garland="fg-garland-peony"/>
  </div>;
  if(id==='rsvp')return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={c.entitlements.customStyle?c.rsvpDeadline:undefined} submitResponse={submitResponse}/>;
  if(id==='gift')return <div className="fg-sec fg-gift">
    <Ribbon className="fg-gift-ribbon" motion={aos('zoom-in',1400,200)}/>
    <Script motion={aos('zoom-in',1500)}>{t.gift}</Script>
    <p className="fg-lede" {...aos('fade-up',1000)}>{t.giftIntro}</p>
    {mode==='catalog'&&<p className="fg-note">{t.demoGift}</p>}
    <div className="fg-accounts" {...aos('fade-up',1000)}>
      {c.bankAccounts.map((account,index)=><article className="fg-card fg-account" key={index}><h3>{account.bank}</h3><p className="fg-account-number">{account.number}</p><p>{account.name}</p><CopyButton value={account.number} locale={locale}/></article>)}
      {c.giftShipping&&<article className="fg-card fg-account fg-shipping"><h3>{t.shipping}</h3><p>{c.giftShipping.recipient}</p><p className="fg-prose">{c.giftShipping.address}</p>{c.giftShipping.notes&&<p>{c.giftShipping.notes}</p>}<CopyButton value={[c.giftShipping.recipient,c.giftShipping.address,c.giftShipping.notes].filter(Boolean).join('\n')} locale={locale}/></article>}
    </div>
    <div className="fg-gift-land" aria-hidden="true">
      <Ornament name="fg-mountains" className="fg-gift-mountains" motion={aos('zoom-out-up',2000,1200)}/>
      <Ornament name="fg-lake-bridge" className="fg-gift-lake" motion={aos('zoom-out-up',2000,1200)}/>
      <Plant name="fg-tree-cypress" className="fg-gift-tree fg-gift-tree-left" sway={6} motion={aos('zoom-in-up',1900,1300)}/>
      <Plant name="fg-tree-cypress" className="fg-gift-tree fg-gift-tree-right" sway={6} motion={aos('zoom-in-up',1900,1300)}/>
      <Plant name="fg-peony-cluster" className="fg-gift-flower fg-gift-flower-left" sway={5} motion={aos('zoom-in-up',2000,1100)}/>
      <Plant name="fg-stem-delphinium" className="fg-gift-stem" sway={4} motion={aos('zoom-in-right',1800,1000)}/>
      <Ornament name="fg-lakeshore" className="fg-gift-shore" motion={aos('zoom-out',1000,800)}/>
      <Plant name="fg-hollyhock" className="fg-gift-flower fg-gift-flower-right" sway={5} motion={aos('zoom-in-up',2000,1100)}/>
    </div>
  </div>;
  if(id==='rundown')return <RundownSection config={c} locale={locale}/>;
  if(id==='turut')return <div className="fg-sec fg-inviting"><Ribbon/><Script>{t.turut}</Script>{c.turutMengundang.map((person,index)=><div className="fg-family" {...aos('fade-up',1000,index*120)} key={index}><h3>{person.name}</h3>{person.note&&<p>{person.note}</p>}</div>)}</div>;
  if(id==='closing')return <>
    <div className="fg-sec fg-thanks">
      <Ornament name="fg-gazebo" className="fg-thanks-gazebo" motion={aos('zoom-in-up',1900,1100)}/>
      <div className="fg-thanks-bed" aria-hidden="true">
        <Plant name="fg-hollyhock" className="fg-thanks-flower fg-thanks-flower-1" sway={6} motion={aos('fade-up',1500,1100)}/>
        <Plant name="fg-stem-delphinium" className="fg-thanks-flower fg-thanks-flower-2" sway={4} motion={aos('fade-up',1500,1200)}/>
        <Plant name="fg-peony-cluster" className="fg-thanks-flower fg-thanks-flower-3" sway={5} motion={aos('fade-up',1400,800)}/>
        <Plant name="fg-stem-foxglove" className="fg-thanks-flower fg-thanks-flower-4" sway={5} motion={aos('fade-up',1500,1100)}/>
        <Plant name="fg-tulips" className="fg-thanks-flower fg-thanks-flower-5" sway={6} motion={aos('zoom-in',1200,800)}/>
      </div>
      <div className="fg-note-card" {...aos('zoom-in',1600,600)}>
        <h2 className="fg-script">{c.closing.heading}</h2>
        <p className="fg-prose">{c.closing.text}</p>
        <p className="fg-signoff"><span>{locale==='en'?'With love,':'Dengan cinta,'}</span>{couple.bride.name} &amp; {couple.groom.name}</p>
      </div>
    </div>
    <div className="fg-sec fg-footnote">
      <span className="fg-footnote-sky" aria-hidden="true"/>
      <Ornament name="fg-flock" className="fg-footnote-flock" motion={aos('zoom-in',1500,3000)}/>
      <Bird className="fg-bird-a" delay={0}/><Bird className="fg-bird-b" delay={4.5} duration={16}/><Bird className="fg-bird-c" delay={9} duration={13}/>
      <div className="fg-footnote-copy">
        <p className="fg-eyebrow" {...aos('fade-up',2000,500)}>{c.coverTitle||t.cover}</p>
        <p className="fg-script fg-footnote-names" {...aos('zoom-in',2400,900)}><span>{couple.bride.name}</span><span className="fg-amp">&amp;</span><span>{couple.groom.name}</span></p>
        {(couple.hashtag||c.closing.source)&&<p className="fg-hashtag" {...aos('fade-up',2000,1300)}>{couple.hashtag||c.closing.source}</p>}
      </div>
      <GardenScene variant="birdbath" className="fg-footnote-scene"/>
    </div>
    <footer className="fg-brand" aria-label="Rimba Digital"><RimbaLogo/></footer>
  </>;
  return null;
}
