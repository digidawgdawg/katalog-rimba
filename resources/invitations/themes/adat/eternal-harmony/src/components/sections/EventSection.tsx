import type { InvitationConfig, Locale } from "../../lib/config-types";
import { dateParts, formatDate, safeUrl, visibleEvents } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Art, KnotDivider, LatticeCorners, Lanterns, LineIcon, SectionTitle, motionProps } from "../Ornaments";

export default function EventSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale),events=visibleEvents(config);
  if(!events.length)return null;
  /** Reference "The Wedding Day": title zoom-in 1500, pines zoom-out-up 2500 at 200/700, crest zoom-in-up 2500/300,
   *  date fade-up 1000. Each event: mountains zoom-out-up 2500/300, frame zoom-in 1000/500, its inside zoom-in 1200/500,
   *  title and time zoom-in 1000/450, venue and map fade-up 1000, landscape zoom-out-up 2500/300,
   *  four lanterns zoom-in-down 2500 at 200/700/1100/1600. */
  return <div className="eh-events">
    <Art name="gold-pine" className="eh-events-pine eh-events-pine-start" reveal="zoom-out-up" duration={2500} delay={200}/>
    <Art name="gold-pine" className="eh-events-pine eh-events-pine-end" reveal="zoom-out-up" duration={2500} delay={700}/>
    <SectionTitle title={t.eventsTitle} duration={1500}/>
    {config.weddingDate&&<p className="eh-events-date" {...motionProps({reveal:"fade-up",duration:1000})}>{formatDate(config.weddingDate,locale)}</p>}
    {events.map(([id,event])=>{
      const parts=dateParts(event.startISO,locale),maps=safeUrl(event.mapsUrl),teaPai=/tea\s*pai/i.test(event.title);
      return <div key={id} className="eh-event">
        <Art name="ink-mountains" className="eh-event-mountains" reveal="zoom-out-up" duration={2500} delay={300}/>
        <article className="eh-event-card" {...motionProps({reveal:"zoom-in",duration:1000,delay:500})}>
          <Lanterns className="eh-event-lanterns" delays={[200,1600,700,1100]}/>
          <LatticeCorners className="eh-event-corners"/>
          <div className="eh-event-inner" {...motionProps({reveal:"zoom-in",duration:1200,delay:500})}>
            {id==="akad"?<Art name="tea-set" className="eh-event-icon"/>:<KnotDivider className="eh-event-knot"/>}
            <h3 {...motionProps({reveal:"zoom-in",duration:1000,delay:450})}>{event.title||(id==="akad"?t.akad:t.eventsTitle)}</h3>
            {teaPai&&<p className="eh-event-note">{t.teaPaiNote}</p>}
            {parts?<div className="eh-event-date" {...motionProps({reveal:"zoom-in",duration:1000,delay:450})}><strong>{parts.day}</strong><span><b>{parts.weekday}</b>{parts.month}</span></div>:<p className="eh-event-note">{event.date||t.datePending}</p>}
            <p className="eh-event-time" {...motionProps({reveal:"zoom-in",duration:1000,delay:450})}><time dateTime={event.startISO||undefined}>{event.time}</time><small>{t.timezone}</small></p>
            {event.venue&&<p className="eh-event-venue" {...motionProps({reveal:"fade-up",duration:1000})}>{event.venue}</p>}
            {event.address&&<p className="eh-event-address" {...motionProps({reveal:"fade-up",duration:1000})}>{event.address}</p>}
            {maps&&<a className="eh-button eh-button-outline" href={maps} target="_blank" rel="noopener noreferrer" {...motionProps({reveal:"fade-up",duration:1000})}><LineIcon kind="pin"/>{t.maps}</a>}
          </div>
        </article>
        <Art name="ink-landscape" className="eh-event-landscape" reveal="zoom-out-up" duration={2500} delay={300}/>
      </div>;
    })}
  </div>;
}
