import type { InvitationConfig, Locale } from "../../lib/config-types";
import { calendarUrl, formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { SectionHeading, Flourish } from "../Ornaments";
import Photo from "../Photo";
import Countdown from "./Countdown";
export default function EventSection({config,id,locale,mode}:{config:InvitationConfig;id:"akad"|"resepsi";locale:Locale;mode:string}) {
 const event=config.events[id],t=getCopy(locale),maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
 const assigned=config.sectionPhotos?.[id]?.find(photo=>safeUrl(photo.src,true))?.src;
 const poster=assigned||(mode==="catalog"?event.photo:"");
 return <div className="eb-section-inner eb-event"><SectionHeading title={event.title||(id==="akad"?t.akad:t.resepsi)}/><div className="eb-event-date"><time dateTime={event.startISO||undefined}>{formatDate(event.startISO,locale)}</time><strong>{event.time}</strong></div><Flourish/>
  {poster&&<figure className="eb-venue-photo"><Photo src={poster} alt={locale==="id"?"Suasana lokasi acara":"The celebration venue"}/>{mode==="catalog"&&<figcaption>{locale==="id"?"Visual lokasi ilustratif":"Illustrative venue photograph"}</figcaption>}</figure>}
  <div className="eb-venue-card"><p className="eb-eyebrow">{locale==="id"?"Tempat perayaan":"The celebration venue"}</p><h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}{maps&&<a className="eb-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps} &nearr;</a>}{calendar&&<a className="eb-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar} &nearr;</a>}</div>{id==="akad"&&<Countdown date={config.weddingDate} locale={locale}/>}</div>;
}
