import type { InvitationConfig, Locale } from "../../lib/config-types";
import { calendarUrl, formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { art, FloralSpray, Flourish, Icon, LandscapeFrame, SectionHeading } from "../Ornaments";
import Photo from "../Photo";
import Countdown from "./Countdown";

/** Large stacked date: "20.02 / Minggu / 2028", formatted in the event's time zone. */
function dateParts(iso:string,locale:Locale,timeZone:string){
 const date=new Date(iso);if(!iso||Number.isNaN(date.getTime()))return null;
 const part=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale==="id"?"id-ID":"en-GB",{timeZone:timeZone||"Asia/Jakarta",...options}).format(date);
 return {day:part({day:"2-digit"}),month:part({month:"2-digit"}),weekday:part({weekday:"long"}),year:part({year:"numeric"})};
}

export default function EventSection({config,id,locale}:{config:InvitationConfig;id:"akad"|"resepsi";locale:Locale;mode:string}) {
 const event=config.events[id],t=getCopy(locale),maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
 const photo=config.sectionPhotos?.[id]?.find(photo=>safeUrl(photo.src,true))?.src;
 const big=dateParts(event.startISO,locale,config.timeZone);
 return <div className={`ar-section-inner ar-event ar-event-${id}`}>
  {id==="akad"&&<div className="ar-save-date" data-ar-reveal="zoom-out">
   <p className="ar-save-label" data-ar-reveal="zoom-in" data-ar-delay="300">{locale==="id"?"Simpan tanggalnya":"Save the date"}</p>
   <div className="ar-save-band" data-ar-reveal="fade-up" data-ar-delay="600"><img className="ar-save-band-art" src={art("frame-band.webp")} alt="" aria-hidden="true" width="1000" height="350" loading="lazy" decoding="async"/><Countdown date={config.weddingDate} locale={locale}/></div>
   {calendar&&<a className="ar-button ar-button-light" href={calendar} target="_blank" rel="noopener noreferrer"><Icon kind="calendar" className="ar-icon-inline"/>{t.calendar}</a>}
  </div>}
  <SectionHeading kicker={id==="akad"?(locale==="id"?"Hari istimewa kami":"Our special day"):undefined} title={event.title||(id==="akad"?t.akad:t.resepsi)}/>
  {big&&<p className="ar-big-date" aria-hidden="true" data-ar-reveal="zoom-out"><span>{big.day}.{big.month}</span><em>{big.weekday}</em><span>{big.year}</span></p>}
  <article className="ar-event-card" data-ar-reveal="fade-up">
   <FloralSpray className="ar-event-spray" flip={id==="resepsi"}/>
   <h3>{event.title||(id==="akad"?t.akad:t.resepsi)}</h3>
   <Flourish className="ar-event-flourish"/>
   <Icon kind="clock" className="ar-event-icon"/><time dateTime={event.startISO||undefined}>{formatDate(event.startISO,locale)}</time><strong>{event.time}</strong>
   <Icon kind="map" className="ar-event-icon"/><p className="ar-event-venue">{event.venue}</p>{event.address&&<p>{event.address}</p>}
   {maps&&<a className="ar-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps} ↗</a>}
   {id==="resepsi"&&calendar&&<a className="ar-text-link" href={calendar} target="_blank" rel="noopener noreferrer"><Icon kind="calendar" className="ar-icon-inline"/>{t.calendar} ↗</a>}
  </article>
  {photo&&<div className="ar-event-photo" data-ar-reveal="zoom-out"><LandscapeFrame><Photo src={photo} alt={event.venue||t.maps}/></LandscapeFrame></div>}
 </div>;
}
