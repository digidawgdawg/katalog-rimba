import type { InvitationConfig, Locale } from "../../lib/config-types";
import { calendarUrl, formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { SectionHeading, FramedPhoto } from "../Ornaments";
import Countdown from "./Countdown";
import WeddingCalendar from "./WeddingCalendar";
export default function EventSection({config,id,locale}:{config:InvitationConfig;id:"akad"|"resepsi";locale:Locale;mode:string}) {
 const event=config.events[id],t=getCopy(locale),maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
 const photo=config.sectionPhotos?.[id]?.find(photo=>safeUrl(photo.src,true))?.src;
 return <div className="vv-section-inner vv-event">
  {id==="akad"&&<><p>{locale==="id"?"Menuju hari bahagia":"Happily ever after begins in"}</p><Countdown date={config.weddingDate} locale={locale}/><WeddingCalendar date={config.weddingDate} locale={locale} timeZone={config.timeZone}/></>}
  <SectionHeading title={event.title||(id==="akad"?t.akad:t.resepsi)}/><div className="vv-event-date"><time dateTime={event.startISO||undefined}>{formatDate(event.startISO,locale)}</time><strong>{event.time}</strong></div>
  {photo&&<FramedPhoto src={photo} alt={event.venue||t.maps}/>}
  <div className="vv-venue-card"><h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}{maps&&<a className="vv-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps} <span aria-hidden="true">↗</span></a>}{calendar&&<a className="vv-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar} <span aria-hidden="true">↗</span></a>}</div>
 </div>;
}
