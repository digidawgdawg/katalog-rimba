import type { InvitationConfig, Locale } from "../../lib/config-types";
import { calendarUrl, formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { SectionHeading, HeritageArt, FramedPhoto, Divider } from "../Ornaments";
import Photo from "../Photo";
import Countdown from "./Countdown";
import WeddingCalendar from "./WeddingCalendar";

/** Day, month and year of the wedding in its own time zone, for the stacked save-the-date stamp. */
function dateStamp(iso:string,locale:Locale,timeZone?:string){
 const date=new Date(iso);
 if(!iso||Number.isNaN(date.getTime()))return null;
 try{
  const part=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale==="id"?"id-ID":"en-GB",{timeZone,...options}).format(date);
  return [part({day:"numeric"}),part({month:"long"}),part({year:"numeric"})];
 }catch{return null;}
}

/** A full-bleed dark band over a couple photo: the label draws a line down to a stacked date and the countdown. */
function SaveTheDate({config,locale}:{config:InvitationConfig;locale:Locale}){
 const photo=[config.gallery[0]?.src,config.couple.bride.photo].find(src=>safeUrl(src,true)),stamp=dateStamp(config.weddingDate,locale,config.timeZone);
 return <div className="jg-save-date" data-jg-motion-skip>
  {photo&&<span className="jg-save-photo" data-jg-ambient aria-hidden="true"><Photo src={photo} alt=""/></span>}
  <p className="jg-save-label" data-jg-reveal="left-slow" data-jg-delay="500">{locale==="id"?"Simpan tanggalnya":"Save the date"}</p>
  <span className="jg-save-line" data-jg-reveal="line" data-jg-delay="900" aria-hidden="true"/>
  {stamp?<time className="jg-save-stamp" dateTime={config.weddingDate} data-jg-reveal="up-slow" data-jg-delay="500">{stamp.map((value,index)=><span key={index}>{value}</span>)}</time>:<time className="jg-save-stamp" data-jg-reveal="zoom">{formatDate(config.weddingDate,locale)}</time>}
  <Divider className="jg-save-divider" reveal="left-slow" delay={500}/>
  <div className="jg-save-countdown" data-jg-reveal="down-slow" data-jg-delay="500"><p>{locale==="id"?"Menuju hari bahagia":"Happily ever after begins in"}</p><Countdown date={config.weddingDate} locale={locale}/></div>
 </div>;
}
export default function EventSection({config,id,locale}:{config:InvitationConfig;id:"akad"|"resepsi";locale:Locale;mode:string}) {
 const event=config.events[id],t=getCopy(locale),maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
 const photo=config.sectionPhotos?.[id]?.find(photo=>safeUrl(photo.src,true))?.src;
 return <div className="jg-section-inner jg-event">
  {id==="akad"&&<><SaveTheDate config={config} locale={locale}/><WeddingCalendar date={config.weddingDate} locale={locale} timeZone={config.timeZone}/></>}
  <SectionHeading title={event.title||(id==="akad"?t.akad:t.resepsi)}/><div className="jg-event-date"><time dateTime={event.startISO||undefined}>{formatDate(event.startISO,locale)}</time><strong>{event.time}</strong></div>
  {photo?<FramedPhoto src={photo} alt={event.venue||t.maps}/>:<HeritageArt kind="joglo" className="jg-location-art"/>}
  <div className="jg-venue-card"><h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}{maps&&<a className="jg-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps} ↗</a>}{calendar&&<a className="jg-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar} ↗</a>}</div>
 </div>;
}
