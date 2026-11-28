import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import RimbaLogo from "../../../../../_shared/components/RimbaLogo";
import PhotoLightbox from "../../../../../_shared/components/PhotoLightbox";
import { withSectionPhotos } from "../../../../../_shared/lib/section-photos";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { appearanceVariables, asset, calendarUrl, countdown, formatDate, instagramUrl, safeUrl, visibleSections } from "../lib/presentation.mjs";
import { observeSectionMotion } from "../lib/section-motion.mjs";
import { Sprig, Garland, FloralGarland, Flourish } from "./Ornaments";
import { getCopy } from "../lib/i18n";
import CoverSection from "./sections/CoverSection";
import RSVPSection from "./sections/RSVPSection";
import GiftSection from "./sections/GiftSection";
import DressCodeSection from "./sections/DressCodeSection";
import AgendaSection from "./sections/AgendaSection";
import VideoSection from "./sections/VideoSection";
import MusicPlayer from "./MusicPlayer";
import InvitationSettings from "./InvitationSettings";
import FallingPetals from "./FallingPetals";

const palettes:Record<string,Record<string,string>>={original:{},sage:{"--bg":"#F4F5EF","--surface":"#FFFFF9","--surface2":"#DFE6D7","--text":"#344530","--textMuted":"#596A52","--accent":"#546C49","--goldDim":"#A9B69B","--fg-blue":"#546C49"},stone:{"--bg":"#F5F2EF","--surface":"#FFFDFA","--surface2":"#E3DBD5","--text":"#493D35","--textMuted":"#6A5D53","--accent":"#796354","--goldDim":"#B7A795","--fg-blue":"#796354"}};

function Countdown({date,locale}:{date:string;locale:Locale}){
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden)setNow(Date.now());},1000);return()=>clearInterval(timer);},[]);
  const values=countdown(date,now),t=getCopy(locale);
  if(!values)return null;
  return <dl className="fg-countdown">{values.map((value:number,index:number)=><div key={index}><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt><dd>{String(value).padStart(2,"0")}</dd></div>)}</dl>;
}

function WeddingCalendar({date,locale}:{date:string;locale:Locale}){
  const day=date.slice(0,10),parsed=new Date(day+"T12:00:00Z");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==day)return null;
  const year=parsed.getUTCFullYear(),month=parsed.getUTCMonth(),selected=parsed.getUTCDate(),padding=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7,total=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const monthLabel=new Intl.DateTimeFormat(locale==="en"?"en-GB":"id-ID",{month:"long",year:"numeric",timeZone:"UTC"}).format(parsed);
  return <div className="fg-calendar" aria-label={formatDate(date,locale)}><p>{monthLabel}</p><div className="fg-calendar-grid" aria-hidden="true">{(locale==="en"?["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]:["Sen","Sel","Rab","Kam","Jum","Sab","Min"]).map((label,index)=><small key={index}>{label}</small>)}{Array.from({length:padding},(_,i)=><span key={"pad"+i}/>)}{Array.from({length:total},(_,i)=><span key={i} className={i+1===selected?"is-wedding-day":""}>{i+1}</span>)}</div></div>;
}

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const [locale,setLocale]=useState<Locale>(config.locale),[palette,setPalette]=useState("original"),[font,setFont]=useState("original"),[shareFeedback,setShareFeedback]=useState("");
  const reader=useRef<HTMLDivElement>(null),[floralsPaused,setFloralsPaused]=useState(false);
  useEffect(()=>setLocale(config.locale),[config.locale]);
  const t=getCopy(locale),en=locale==="en",ids=visibleSections(manifest,config,videoUrl),rights=config.entitlements;
  const decorations=rights.customStyle&&style?.decorations!==false&&style?.animation!==false;
  const variables:Record<string,string>={};
  if(mode==="catalog"){Object.assign(variables,palettes[palette]??{});if(font!=="original")variables["--font-display"]=font;}else if(rights.customStyle){Object.assign(variables,appearanceVariables(style));}
  if(variables["--font-display"])variables["--fg-script"]=variables["--font-display"];
  if(variables["--accent"])variables["--fg-blue"]=variables["--accent"];
  useEffect(()=>{
    if(!reader.current)return;
    return observeSectionMotion(reader.current,{enabled:style?.animation!==false,rich:rights.customStyle&&style?.decorations!==false});
  },[config,locale,videoUrl,mode,style?.animation,style?.decorations,rights.customStyle,ids.join(',')]);

  async function share(){const url=safeUrl(config.shareUrl);if(!url||mode==="private")return;try{if(navigator.share)await navigator.share({title:config.coverTitle,url});else{await navigator.clipboard.writeText(url);setShareFeedback(t.shareCopied);}}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setShareFeedback(t.shareFailed);}}

  function section(id:string){
    const c=withSectionPhotos(config,id),couple=c.couple,photo=safeUrl(c.gallery[0]?.src,true);
    if(id==="cover")return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} heroSrc={safeUrl(c.sectionPhotos?.cover?.[0]?.src,true)||undefined} locale={locale}/>;
    if(id==="greeting")return <div className="fg-letter fg-welcome"><Flourish/><h2>{c.greeting.heading}</h2><p>{c.greeting.text}</p><p className="fg-signature">{couple.bride.name} &amp; {couple.groom.name}</p><h3>{en?"Save our date":"Simpan tanggalnya"}</h3><WeddingCalendar date={c.weddingDate} locale={locale}/><p className="fg-date-caption">{formatDate(c.weddingDate,locale)}</p><FloralGarland/></div>;
    if(id==="couple")return <div className="fg-letter fg-couple"><Sprig/><h2>{en?"Two hearts, one story":"Dua hati, satu cerita"}</h2><FloralGarland/>{[couple.bride,couple.groom].map((person,index)=><article key={index}>{safeUrl(person.photo,true)&&<img src={person.photo} width={360} height={460} alt={person.name} loading="lazy"/>}<h3>{person.fullName||person.name}</h3><p>{person.parents}</p>{instagramUrl(person.instagram)&&<a className="fg-text-link" href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer">Instagram ↗</a>}</article>)}{couple.quote&&<div className="fg-love-note"><span className="fg-love-word" aria-hidden="true">{en?"Love":"Cinta"}</span><blockquote>{couple.quote}</blockquote></div>}</div>;
    if(id==="akad"||id==="resepsi"){
      const event=c.events[id],calendar=calendarUrl(event,couple);
      return <div className="fg-letter fg-event"><Flourish/><h2>{id==="akad"?t.akad:t.resepsi}</h2><time dateTime={event.startISO}>{formatDate(event.startISO,locale)}</time><strong className="fg-event-hour">{event.time}</strong><h3>{event.venue}</h3><p>{event.address}</p>{calendar&&<a className="fg-button fg-button-outline" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar} ↗</a>}</div>;
    }
    if(id==="location"){
      const venuePhoto=c.gallery!==config.gallery?photo:mode==="catalog"?asset("images/givre-venue.webp"):"",maps=safeUrl(c.events.akad.mapsUrl);
      return <div className="fg-location">{venuePhoto&&<figure className="fg-torn-photo"><img src={venuePhoto} width={1200} height={800} alt={en?"Celebration setting":"Suasana tempat perayaan"} loading="lazy"/></figure>}<div className="fg-letter"><h2>{t.location}</h2><h3>{c.events.akad.venue}</h3><p>{c.events.akad.address}</p>{maps&&<a className="fg-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps} ↗</a>}</div></div>;
    }
    if(id==="lovestory")return <div className="fg-story">{photo&&<figure className="fg-torn-photo fg-story-photo"><img src={photo} width={1024} height={1536} alt={en?"Our story":"Cerita kedua mempelai"} loading="lazy"/></figure>}<div className="fg-letter"><h2>{t.lovestory}</h2>{c.loveStory.map((chapter,index)=><article key={index}>{chapter.year&&<time>{chapter.year}</time>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></article>)}</div></div>;
    if(id==="gallery")return <div className="fg-letter fg-album"><h2>{en?"Our little memories":"Lembar kenangan"}</h2><p className="fg-section-intro">{en?"Little moments we want to keep forever.":"Hal-hal kecil yang ingin kami kenang selamanya."}</p><PhotoLightbox photos={c.gallery} locale={locale} prefix="fg" renderGallery={({photos,openPhoto})=><div className="fg-photo-grid">{photos.map((item,index)=><button key={item.src+index} type="button" onClick={event=>openPhoto(index,event.currentTarget)} aria-label={`${t.enlarge} ${index+1}: ${item.alt||t.photo}`}><img src={item.src} width={640} height={800} alt={item.alt||t.photo} loading="lazy" decoding="async"/></button>)}</div>}/></div>;
    if(id==="dresscode")return <DressCodeSection config={c} locale={locale}/>;
    if(id==="gift")return <GiftSection config={c} locale={locale} mode={mode}/>;
    if(id==="video")return <VideoSection src={rights.video?videoUrl:null} poster={photo||undefined} locale={locale} mode={mode}/>;
    if(id==="rsvp")return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={c.rsvpDeadline} artwork={c.gallery!==config.gallery?photo:undefined} submitResponse={submitResponse}/>;
    if(id==="extras")return <AgendaSection config={c} locale={locale}/>;
    if(id==="guestinfo")return <div className="fg-letter fg-guestinfo"><Flourish/><h2>{en?"A little guidance":"Untuk kenyamanan Anda"}</h2>{[[en?"Getting here":"Menuju perayaan",c.guestInfo.transport],[en?"Where to stay":"Tempat beristirahat",c.guestInfo.accommodation],[en?"A note from us":"Catatan dari kami",c.guestInfo.note]].filter(([,text])=>text).map(([heading,text])=><article key={heading}><h3>{heading}</h3><p>{text}</p></article>)}</div>;
    if(id==="closing")return <div className="fg-letter fg-closing"><Garland/><h2>{c.closing.heading}</h2><p className="fg-countdown-heading">{en?"Until our wedding day":"Menuju hari bahagia"}</p><Countdown date={c.weddingDate} locale={locale}/><p>{c.closing.text}</p><p className="fg-signature">{couple.bride.name}<em>&amp;</em>{couple.groom.name}</p>{c.closing.source&&<p>{c.closing.source}</p>}<div className="fg-share-actions"><button className="fg-button fg-button-outline" type="button" onClick={share} disabled={!safeUrl(c.shareUrl)||mode==="private"}>{t.share}</button>{safeUrl(c.shareUrl)&&mode!=="private"&&<a className="fg-text-link" href={`https://wa.me/?text=${encodeURIComponent((c.shareMessage||c.coverTitle)+"\n"+c.shareUrl)}`} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>}</div><p role="status" className="fg-feedback">{shareFeedback}</p>{(c.sectionPhotos?.closing?.length??0)>0&&photo&&<figure className="fg-torn-photo fg-closing-photo"><img src={photo} width={1024} height={1536} alt={en?"Together, always":"Bersama, selamanya"} loading="lazy"/></figure>}<Sprig/><footer className="fg-brand-footer"><RimbaLogo size={48} className="fg-rimba-mark"/></footer></div>;
    return null;
  }
  if(!ids.length)return <main className="fg-loading" role="status">{t.empty}</main>;
  return <main className="fg-master" lang={locale} data-mode={mode} data-florals-paused={String(floralsPaused)} data-animation={style?.animation!==false?"on":"off"} style={variables as CSSProperties}><div className="fg-reader" data-scroll-reader tabIndex={0} aria-label={en?'Invitation contents':'Isi undangan'} ref={reader}>{ids.map(id=><section id={`fg-${id}`} key={id} className={`fg-section fg-section-${id} ${["greeting","rsvp"].includes(id)?"fg-panel-wash":"fg-panel-paper"}`} data-givre-section={id} aria-label={manifest.sections.find(item=>item.id===id)?.title}>{section(id)}</section>)}<InvitationSettings locale={locale} setLocale={setLocale} demo={mode==="catalog"} palette={palette} font={font} onPalette={setPalette} onFont={setFont}/></div>{decorations&&<><FallingPetals/><button className="fg-floral-control" type="button" aria-pressed={floralsPaused} aria-label={en?floralsPaused?"Resume flower animation":"Pause flower animation":floralsPaused?"Lanjutkan animasi bunga":"Jeda animasi bunga"} title={en?floralsPaused?"Resume flower animation":"Pause flower animation":floralsPaused?"Lanjutkan animasi bunga":"Jeda animasi bunga"} onClick={()=>setFloralsPaused(value=>!value)}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M5 20C4 9 11 3 20 3c0 11-6 17-15 17Zm0 0L17 6"/>{floralsPaused&&<path d="m3 21 18-18"/>}</svg></button></>}<MusicPlayer src={config.music.src||config.music.file} title={config.music.title} locale={locale}/></main>;
}

