import type { InvitationConfig, Locale } from "../../lib/config-types";
import { calendarUrl, formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { SectionHeading, HeritageArt, Songket } from "../Ornaments";
import Photo from "../Photo";
import Countdown from "./Countdown";
import WeddingCalendar from "./WeddingCalendar";
export default function EventSection({config,id,locale}:{config:InvitationConfig;id:"akad"|"resepsi";locale:Locale;mode:string}) {
 const event=config.events[id],t=getCopy(locale),maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
 const photo=config.sectionPhotos?.[id]?.find(photo=>safeUrl(photo.src,true))?.src;
 return <div className="sk-section-inner sk-event">
  <SectionHeading title={event.title||(id==="akad"?t.akad:t.resepsi)}/><div className="sk-event-date"><time dateTime={event.startISO||undefined}>{formatDate(event.startISO,locale)}</time><strong>{event.time}</strong></div>
  <figure className="sk-event-venue-visual">{photo?<Photo src={photo} alt={event.venue||t.maps}/>:<HeritageArt kind="pavilion" className="sk-location-art"/>}</figure>
  <div className="sk-venue-card"><h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}<div className="sk-event-actions">{maps&&<a className="sk-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}<span aria-hidden="true">{"\u2197"}</span></a>}{calendar&&<a className="sk-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div></div>
  {id==="akad"&&<div className="sk-event-prelude"><p>{locale==="id"?"Menuju hari bahagia":"Happily ever after begins in"}</p><Countdown date={config.weddingDate} locale={locale}/><WeddingCalendar date={config.weddingDate} locale={locale} timeZone={config.timeZone}/></div>}
  <Songket/>
 </div>;
}
