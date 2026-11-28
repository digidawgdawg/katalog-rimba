import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import RimbaLogo from "../../../../../_shared/components/RimbaLogo";
import PhotoLightbox from "../../../../../_shared/components/PhotoLightbox";
import { withSectionPhotos } from "../../../../../_shared/lib/section-photos";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { agendaItems, appearanceVariables, asset, calendarUrl, countdown, formatDate, instagramUrl, safeUrl, visibleSections } from "../lib/presentation.mjs";
import { observeSectionMotion } from "../lib/section-motion.mjs";
import { getCopy } from "../lib/i18n";
import CoverSection from "./sections/CoverSection";
import RSVPSection from "./sections/RSVPSection";
import GiftSection from "./sections/GiftSection";
import DressCodeSection from "./sections/DressCodeSection";
import VideoSection from "./sections/VideoSection";
import MusicPlayer from "./MusicPlayer";
import InvitationSettings from "./InvitationSettings";

const palettes:Record<string,Record<string,string>>={original:{},sage:{"--bg":"#F5F6EE","--surface":"#FFFFF8","--text":"#35402E","--textMuted":"#5B6552","--accent":"#586B4E","--goldDim":"#BAC4AB"},stone:{"--bg":"#F4F2EE","--surface":"#FDFCFA","--text":"#3F3A35","--textMuted":"#69615A","--accent":"#6E6154","--goldDim":"#BEB6AB"}};

function Countdown({date,locale}:{date:string;locale:Locale}){
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden)setNow(Date.now());},1000);return()=>clearInterval(timer);},[]);
  const values=countdown(date,now),t=getCopy(locale);
  if(!values)return null;
  return <dl className="lv-countdown">{values.map((value:number,index:number)=><div key={index}><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt><dd>{String(value).padStart(2,"0")}</dd></div>)}</dl>;
}

function WeddingCalendar({date,locale}:{date:string;locale:Locale}){
  const day=date.slice(0,10),parsed=new Date(day+"T12:00:00Z");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==day)return null;
  const year=parsed.getUTCFullYear(),month=parsed.getUTCMonth(),selected=parsed.getUTCDate(),padding=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7,total=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const monthLabel=new Intl.DateTimeFormat(locale==="en"?"en-GB":"id-ID",{month:"long",year:"numeric",timeZone:"UTC"}).format(parsed);
  return <div className="lv-calendar" aria-label={formatDate(date,locale)}><p>{monthLabel}</p><div className="lv-calendar-grid" aria-hidden="true">{(locale==="en"?["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]:["Sen","Sel","Rab","Kam","Jum","Sab","Min"]).map((label,index)=><small key={index}>{label}</small>)}{Array.from({length:padding},(_,i)=><span key={"pad"+i}/>)}{Array.from({length:total},(_,i)=><span key={i} className={i+1===selected?"is-wedding-day":""}>{i+1}</span>)}</div></div>;
}

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const [locale,setLocale]=useState<Locale>(config.locale),[palette,setPalette]=useState("original"),[font,setFont]=useState("original"),[shareFeedback,setShareFeedback]=useState("");
  const reader=useRef<HTMLDivElement>(null);
  useEffect(()=>setLocale(config.locale),[config.locale]);
  const t=getCopy(locale),en=locale==="en",ids=visibleSections(manifest,config,videoUrl),rights=config.entitlements;
  const variables=mode==="catalog"?{...(palettes[palette]??{}),...(font!=="original"?{"--font-display":font}:{})}:rights.customStyle?appearanceVariables(style):{};
  useEffect(()=>{
    if(!reader.current)return;
    return observeSectionMotion(reader.current,{enabled:style?.animation!==false});
  },[mode,style?.animation,rights.customStyle,ids.join(',')]);

  async function share(){const url=safeUrl(config.shareUrl);if(!url||mode==="private")return;try{if(navigator.share)await navigator.share({title:config.coverTitle,url});else{await navigator.clipboard.writeText(url);setShareFeedback(t.shareCopied);}}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setShareFeedback(t.shareFailed);}}

  function section(id:string){
    const c=withSectionPhotos(config,id),couple=c.couple,photo=safeUrl(c.gallery[0]?.src,true);
    if(id==="cover")return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} heroSrc={safeUrl(c.sectionPhotos?.cover?.[0]?.src,true)||photo} locale={locale}/>;
    if(id==="greeting")return <div className="lv-letter lv-welcome"><p className="lv-salutation">{en?"A letter for you":"Sepucuk surat untuk Anda"}</p><h2>{c.greeting.heading}</h2><p>{c.greeting.text}</p><p className="lv-signature">{couple.bride.name} &amp; {couple.groom.name}</p><h3>{en?"We are waiting for you":"Kami menanti Anda"}</h3><WeddingCalendar date={c.weddingDate} locale={locale}/><p className="lv-date-caption">{formatDate(c.weddingDate,locale)}</p><Countdown date={c.weddingDate} locale={locale}/></div>;
    if(id==="couple")return <div className="lv-letter lv-couple"><h2>{en?"Two hearts, one story":"Dua hati, satu cerita"}</h2>{[couple.bride,couple.groom].map((person,index)=><article key={index}>{safeUrl(person.photo,true)&&<img src={person.photo} width={360} height={460} alt={person.name} loading="lazy"/>}<h3>{person.fullName||person.name}</h3><p>{person.parents}</p>{instagramUrl(person.instagram)&&<a className="lv-text-link" href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer">Instagram ↗</a>}</article>)}{couple.quote&&<blockquote>{couple.quote}</blockquote>}</div>;
    if(id==="akad"||id==="resepsi"){
      const event=c.events[id],calendar=calendarUrl(event,couple);
      return <div className="lv-letter lv-event"><span className="lv-ink-stroke" aria-hidden="true"/><h2>{id==="akad"?t.akad:t.resepsi}</h2><time dateTime={event.startISO}>{formatDate(event.startISO,locale)}</time><strong className="lv-event-hour">{event.time}</strong><h3>{event.venue}</h3><p>{event.address}</p>{calendar&&<a className="lv-button lv-button-outline" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar} ↗</a>}</div>;
    }
    if(id==="location"){
      const venuePhoto=c.gallery!==config.gallery?photo:mode==="catalog"?asset("images/linen-table.webp"):"",maps=safeUrl(c.events.akad.mapsUrl);
      return <div className="lv-location">{venuePhoto&&<figure className="lv-torn-photo"><img src={venuePhoto} width={1200} height={800} alt={en?"Celebration setting":"Suasana tempat perayaan"} loading="lazy"/></figure>}<div className="lv-letter"><h2>{t.location}</h2><h3>{c.events.akad.venue}</h3><p>{c.events.akad.address}</p>{maps&&<a className="lv-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps} ↗</a>}</div></div>;
    }
    if(id==="lovestory")return <div className="lv-story">{photo&&<figure className="lv-torn-photo lv-story-photo"><img src={photo} width={1024} height={1536} alt={en?"Our story":"Cerita kedua mempelai"} loading="lazy"/></figure>}<div className="lv-letter"><h2>{t.lovestory}</h2>{c.loveStory.map((chapter,index)=><article key={index}>{chapter.year&&<time>{chapter.year}</time>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></article>)}</div></div>;
    if(id==="gallery")return <div className="lv-letter lv-album"><h2>{en?"Pages of our story":"Lembar kenangan"}</h2><p className="lv-section-intro">{en?"Little moments we want to keep forever.":"Hal-hal kecil yang ingin kami kenang selamanya."}</p><PhotoLightbox photos={c.gallery} locale={locale} prefix="lv" renderGallery={({photos,openPhoto})=><div className="lv-photo-grid">{photos.map((item,index)=><button key={item.src+index} type="button" onClick={event=>openPhoto(index,event.currentTarget)} aria-label={`${t.enlarge} ${index+1}: ${item.alt||t.photo}`}><img src={item.src} width={640} height={800} alt={item.alt||t.photo} loading="lazy" decoding="async"/></button>)}</div>}/></div>;
    if(id==="dresscode")return <DressCodeSection config={c} locale={locale}/>;
    if(id==="gift")return <GiftSection config={c} locale={locale} mode={mode}/>;
    if(id==="video")return <VideoSection src={rights.video?videoUrl:null} poster={photo||undefined} locale={locale} mode={mode}/>;
    if(id==="rsvp")return <RSVPSection locale={locale} mode={mode} guest={guest} artwork={c.gallery!==config.gallery?photo:undefined} submitResponse={submitResponse}/>;
    if(id==="extras")return <div className="lv-letter lv-agenda"><h2>{en?"The day's little moments":"Rangkaian hari bahagia"}</h2><ol>{agendaItems(c.rundown).map((item,index)=><li key={index}><time>{item.time}</time><p>{item.title}</p></li>)}</ol>{c.turutMengundang.length>0&&<div className="lv-inviting"><h3>{t.inviting}</h3>{c.turutMengundang.map((person,index)=><p key={index}>{person.name}{person.note&&<small>{person.note}</small>}</p>)}</div>}</div>;
    if(id==="closing")return <div className="lv-letter lv-closing"><h2>{c.closing.heading}</h2><p>{c.closing.text}</p><p className="lv-signature">{couple.bride.name}<em>&amp;</em>{couple.groom.name}</p>{c.closing.source&&<p>{c.closing.source}</p>}<div className="lv-share-actions"><button className="lv-button lv-button-outline" type="button" onClick={share} disabled={!safeUrl(c.shareUrl)||mode==="private"}>{t.share}</button>{safeUrl(c.shareUrl)&&mode!=="private"&&<a className="lv-text-link" href={`https://wa.me/?text=${encodeURIComponent((c.shareMessage||c.coverTitle)+"\n"+c.shareUrl)}`} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>}</div><p role="status" className="lv-feedback">{shareFeedback}</p><footer className="lv-brand-footer"><RimbaLogo size={48} className="lv-rimba-mark"/></footer></div>;
    return null;
  }
  if(!ids.length)return <main className="lv-loading" role="status">{t.empty}</main>;
  return <main className="lv-master" lang={locale} data-mode={mode} data-animation={style?.animation!==false?"on":"off"} style={variables as CSSProperties}><div className="lv-reader" data-scroll-reader ref={reader}>{ids.map(id=><section id={`lv-${id}`} key={id} className={`lv-section lv-section-${id}`} data-linen-section={id} aria-label={manifest.sections.find(item=>item.id===id)?.title}>{section(id)}</section>)}<InvitationSettings locale={locale} setLocale={setLocale} demo={mode==="catalog"} palette={palette} font={font} onPalette={setPalette} onFont={setFont}/></div><MusicPlayer src={config.music.src||config.music.file} title={config.music.title} locale={locale}/></main>;
}

