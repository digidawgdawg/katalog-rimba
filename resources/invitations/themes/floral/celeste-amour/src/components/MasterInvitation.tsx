import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import RimbaLogo from "../../../../../_shared/components/RimbaLogo";
import PhotoLightbox from "../../../../../_shared/components/PhotoLightbox";
import { withSectionPhotos } from "../../../../../_shared/lib/section-photos";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { appearanceVariables, asset, countdown, formatDate, instagramUrl, safeUrl, visibleSections } from "../lib/presentation.mjs";
import { observeSectionMotion } from "../lib/section-motion.mjs";
import { Cherub, Garland, Flourish } from "./Ornaments";
import { getCopy } from "../lib/i18n";
import CoverSection from "./sections/CoverSection";
import RSVPSection from "./sections/RSVPSection";
import GiftSection from "./sections/GiftSection";
import DressCodeSection from "./sections/DressCodeSection";
import VideoSection from "./sections/VideoSection";
import MusicPlayer from "./MusicPlayer";
import InvitationSettings from "./InvitationSettings";
import EventSection from "./sections/EventSection";
import AgendaSection from "./sections/AgendaSection";
import LoveStorySection from "./sections/LoveStorySection";

const palettes:Record<string,Record<string,string>>={original:{},sage:{"--bg":"#F2F4ED","--surface":"#FFFFF9","--surface2":"#DDE3D4","--text":"#344330","--textMuted":"#5C6954","--accent":"#516A46","--goldDim":"#A5B28D","--ca-lavender":"#526545"},stone:{"--bg":"#F4F1EE","--surface":"#FFFDFA","--surface2":"#E3DBD5","--text":"#433A35","--textMuted":"#6A5E55","--accent":"#756350","--goldDim":"#B9AA97","--ca-lavender":"#756350"}};

function Countdown({date,locale}:{date:string;locale:Locale}){
  const [now,setNow]=useState(()=>Date.now());
  useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden)setNow(Date.now());},1000);return()=>clearInterval(timer);},[]);
  const values=countdown(date,now),t=getCopy(locale);
  if(!values)return null;
  return <dl className="ca-countdown">{values.map((value:number,index:number)=><div key={index}><dt>{[t.days,t.hours,t.minutes,t.seconds][index]}</dt><dd>{String(value).padStart(2,"0")}</dd></div>)}</dl>;
}

function WeddingCalendar({date,locale}:{date:string;locale:Locale}){
  const day=date.slice(0,10),parsed=new Date(day+"T12:00:00Z");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==day)return null;
  const year=parsed.getUTCFullYear(),month=parsed.getUTCMonth(),selected=parsed.getUTCDate(),padding=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7,total=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const monthLabel=new Intl.DateTimeFormat(locale==="en"?"en-GB":"id-ID",{month:"long",year:"numeric",timeZone:"UTC"}).format(parsed);
  return <div className="ca-calendar" aria-label={formatDate(date,locale)}><p>{monthLabel}</p><div className="ca-calendar-grid" aria-hidden="true">{(locale==="en"?["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]:["Sen","Sel","Rab","Kam","Jum","Sab","Min"]).map((label,index)=><small key={index}>{label}</small>)}{Array.from({length:padding},(_,i)=><span key={"pad"+i}/>)}{Array.from({length:total},(_,i)=><span key={i} className={i+1===selected?"is-wedding-day":""}>{i+1}</span>)}</div></div>;
}

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const [locale,setLocale]=useState<Locale>(config.locale),[palette,setPalette]=useState("original"),[font,setFont]=useState("original"),[shareFeedback,setShareFeedback]=useState(""),[decorationsPaused,setDecorationsPaused]=useState(false);
  const reader=useRef<HTMLDivElement>(null);
  const motionSeen=useRef(new WeakSet<Element>());
  useEffect(()=>setLocale(config.locale),[config.locale]);
  const t=getCopy(locale),en=locale==="en",ids=visibleSections(manifest,config,videoUrl),rights=config.entitlements;
  const variables=mode==="catalog"?{...(palettes[palette]??{}),...(font!=="original"?{"--font-display":font}:{})}:rights.customStyle?appearanceVariables(style):{};
  useEffect(()=>{
    if(!reader.current)return;
    return observeSectionMotion(reader.current,{enabled:style?.animation!==false,seen:motionSeen.current});
  },[mode,style?.animation,rights.customStyle,ids.join(',')]);

  async function share(){const url=safeUrl(config.shareUrl);if(!url||mode==="private")return;try{if(navigator.share)await navigator.share({title:config.coverTitle,url});else{await navigator.clipboard.writeText(url);setShareFeedback(t.shareCopied);}}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setShareFeedback(t.shareFailed);}}

  function section(id:string){
    const c=withSectionPhotos(config,id),couple=c.couple,photo=safeUrl(c.gallery[0]?.src,true);
    if(id==="cover")return <CoverSection couple={couple} weddingDate={c.weddingDate} title={c.coverTitle} heroSrc={safeUrl(c.sectionPhotos?.cover?.[0]?.src,true)||photo} locale={locale}/>;
    if(id==="greeting")return <div className="ca-letter ca-welcome"><div className="ca-welcome-sheet"><Flourish/><h2>{c.greeting.heading}</h2><p>{c.greeting.text}</p><p className="ca-signature">{couple.bride.name} &amp; {couple.groom.name}</p></div><div className="ca-date-letter"><h3>{en?"Save our date":"Simpan tanggalnya"}</h3><WeddingCalendar date={c.weddingDate} locale={locale}/><p className="ca-date-caption">{formatDate(c.weddingDate,locale)}</p></div><Garland/></div>;
    if(id==="couple")return <div className="ca-letter ca-couple"><Cherub/><h2>{en?"Two hearts, one story":"Dua hati, satu cerita"}</h2>{[couple.bride,couple.groom].map((person,index)=><article key={index}>{safeUrl(person.photo,true)&&<img src={person.photo} width={360} height={460} alt={person.name} loading="lazy"/>}<h3>{person.fullName||person.name}</h3><p>{person.parents}</p>{instagramUrl(person.instagram)&&<a className="ca-text-link" href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer">Instagram ↗</a>}</article>)}{couple.quote&&<blockquote>{couple.quote}</blockquote>}</div>;
    if(id==="akad"||id==="resepsi")return <EventSection config={c} locale={locale} id={id} photo={c.gallery!==config.gallery?photo:undefined}/>;
    if(id==="location"){
      const venuePhoto=c.gallery!==config.gallery?photo:mode==="catalog"?asset("images/celeste-venue.webp"):"",maps=safeUrl(c.events.akad.mapsUrl);
      return <div className="ca-location">{venuePhoto&&<figure className="ca-torn-photo"><img src={venuePhoto} width={1200} height={800} alt={en?"Celebration setting":"Suasana tempat perayaan"} loading="lazy"/></figure>}<div className="ca-letter"><h2>{t.location}</h2><h3>{c.events.akad.venue}</h3><p>{c.events.akad.address}</p>{maps&&<a className="ca-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps} ↗</a>}</div></div>;
    }
    if(id==="lovestory")return <LoveStorySection config={c} locale={locale}/>;
    if(id==="gallery")return <div className="ca-letter ca-album"><h2>{en?"A garden of memories":"Taman kenangan"}</h2><p className="ca-section-intro">{en?"Little moments we want to keep forever.":"Hal-hal kecil yang ingin kami kenang selamanya."}</p><PhotoLightbox photos={c.gallery} locale={locale} prefix="st" renderGallery={({photos,openPhoto})=><div className="ca-photo-grid">{photos.map((item,index)=><button key={item.src+index} type="button" onClick={event=>openPhoto(index,event.currentTarget)} aria-label={`${t.enlarge} ${index+1}: ${item.alt||t.photo}`}><img src={item.src} width={640} height={800} alt={item.alt||t.photo} loading="lazy" decoding="async"/></button>)}</div>}/></div>;
    if(id==="dresscode")return <DressCodeSection config={c} locale={locale}/>;
    if(id==="gift")return <GiftSection config={c} locale={locale} mode={mode}/>;
    if(id==="video")return <VideoSection src={rights.video?videoUrl:null} poster={photo||undefined} locale={locale} mode={mode}/>;
    if(id==="rsvp")return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={c.rsvpDeadline} artwork={c.gallery!==config.gallery?photo:undefined} submitResponse={submitResponse}/>;
    if(id==="extras")return <AgendaSection config={c} locale={locale}/>;
    if(id==="guestinfo")return <div className="ca-letter ca-guestinfo"><Flourish/><h2>{en?"A little guidance":"Untuk kenyamanan Anda"}</h2><div className="ca-guest-guide">{[[en?"Getting here":"Menuju perayaan",c.guestInfo.transport,"transport"],[en?"Where to stay":"Tempat beristirahat",c.guestInfo.accommodation,"stay"],[en?"A note from us":"Catatan dari kami",c.guestInfo.note,"note"]].filter(([,text])=>text).map(([heading,text,kind])=><article key={heading}><svg className="ca-guide-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d={kind==="transport"?"M16 28S5 18 5 12a11 11 0 0 1 22 0c0 6-11 16-11 16Z M16 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z":kind==="stay"?"M4 26V7m24 19V7M4 21h24M8 17v-7h16v7M4 17h24":"M7 4h18v24H7V4Zm4 7h10m-10 5h10m-10 5h6"}/></svg><div><h3>{heading}</h3><p>{text}</p></div></article>)}</div></div>;
    if(id==="closing")return <div className="ca-letter ca-closing"><Garland/><h2>{c.closing.heading}</h2><p className="ca-countdown-heading">{en?"Until our wedding day":"Menuju hari bahagia"}</p><Countdown date={c.weddingDate} locale={locale}/><p>{c.closing.text}</p><p className="ca-signature">{couple.bride.name}<em>&amp;</em>{couple.groom.name}</p>{c.closing.source&&<p>{c.closing.source}</p>}<div className="ca-share-actions"><button className="ca-button ca-button-outline" type="button" onClick={share} disabled={!safeUrl(c.shareUrl)||mode==="private"}>{t.share}</button>{safeUrl(c.shareUrl)&&mode!=="private"&&<a className="ca-text-link" href={`https://wa.me/?text=${encodeURIComponent((c.shareMessage||c.coverTitle)+"\n"+c.shareUrl)}`} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>}</div><p role="status" className="ca-feedback">{shareFeedback}</p>{photo&&<figure className="ca-torn-photo ca-closing-photo"><img src={photo} width={1024} height={1536} alt={en?"Together, always":"Bersama, selamanya"} loading="lazy"/></figure>}<footer className="ca-brand-footer"><RimbaLogo size={48} className="ca-rimba-mark"/></footer></div>;
    return null;
  }
  if(!ids.length)return <main className="ca-loading" role="status">{t.empty}</main>;
  return <main className="ca-master" lang={locale} data-mode={mode} data-animation={style?.animation!==false?"on":"off"} data-decorations={style?.animation!==false&&(style?.decorations??rights.customStyle)?"on":"off"} data-decorations-paused={decorationsPaused?"true":"false"} style={variables as CSSProperties}><div className="ca-reader" data-scroll-reader tabIndex={0} aria-label={en?'Invitation contents':'Isi undangan'} ref={reader}>{ids.map(id=><section id={`ca-${id}`} key={id} className={`ca-section ca-section-${id} ${["extras","dresscode","rsvp"].includes(id)?"ca-panel-lavender":"ca-panel-paper"}`} data-celeste-section={id} aria-label={manifest.sections.find(item=>item.id===id)?.title}>{section(id)}</section>)}<InvitationSettings locale={locale} setLocale={setLocale} demo={mode==="catalog"} palette={palette} font={font} onPalette={setPalette} onFont={setFont}/></div>{style?.animation!==false&&(style?.decorations??rights.customStyle)&&<button className="ca-motion-toggle" type="button" onClick={()=>setDecorationsPaused(value=>!value)} aria-pressed={decorationsPaused} aria-label={en?decorationsPaused?"Resume decorative motion":"Pause decorative motion":decorationsPaused?"Lanjutkan animasi dekorasi":"Jeda animasi dekorasi"}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M12 8C6-2 0 7 8 11-3 14 5 24 11 16c4 11 15 3 7-4 11-5 1-14-5-5C17-3 6-2 12 8Z"/><circle cx="12" cy="12" r="2"/>{decorationsPaused&&<path d="m4 20 16-16"/>}</svg></button>}<MusicPlayer src={config.music.src||config.music.file} title={config.music.title} locale={locale}/></main>;
}

