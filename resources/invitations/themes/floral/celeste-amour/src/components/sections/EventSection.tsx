import type { InvitationConfig, Locale } from "../../lib/config-types";
import { calendarUrl, formatDate, safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Flourish } from "../Ornaments";
import BotanicalArt from "../BotanicalArt";

export default function EventSection({config,locale,id,photo}:{config:InvitationConfig;locale:Locale;id:"akad"|"resepsi";photo?:string}){
  const event=config.events[id],t=getCopy(locale),calendar=calendarUrl(event,config.couple),maps=safeUrl(event.mapsUrl),picture=safeUrl(photo,true);
  return <div className={`ca-letter ca-event ${id==="resepsi"?"ca-reception":""}`}>
    <Flourish/><h2>{event.title||t[id]}</h2>
    <div className="ca-reception-ticket">
      <div className="ca-event-stamp" aria-hidden="true"><span>{event.day}</span><strong>{/^\d{4}-\d{2}-\d{2}/.test(event.startISO)?Number(event.startISO.slice(8,10)):"♡"}</strong></div>
      <time dateTime={event.startISO}>{formatDate(event.startISO,locale)}</time><strong className="ca-event-hour">{event.time}</strong>
      <div className="ca-event-venue"><h3>{event.venue}</h3><p>{event.address}</p></div>
      {picture&&<figure className="ca-event-photo"><img src={picture} alt={event.venue} width={960} height={720} loading="lazy" decoding="async"/></figure>}
      <div className="ca-event-actions">{maps&&<a className="ca-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}<span aria-hidden="true">↗</span></a>}{calendar&&<a className="ca-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div>
      <BotanicalArt className="ca-event-flower"/>
    </div>
  </div>;
}
