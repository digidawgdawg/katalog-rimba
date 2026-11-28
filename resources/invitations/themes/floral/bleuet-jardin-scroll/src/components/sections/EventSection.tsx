import type {ReactNode} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {asset,calendarUrl,formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Heading} from '../Stationery';
import Photo from '../Photo';
import WeddingCalendar from '../WeddingCalendar';

export default function EventSection({id,config,locale,children}:{id:'akad'|'resepsi';config:InvitationConfig;locale:Locale;children?:ReactNode}){
  const event=config.events[id],t=getCopy(locale);
  const maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  const photo=config.sectionPhotos?.[id]?.find(photo=>safeUrl(photo.src,true));
  return <div className={`bj-sheet bj-event bj-event-editorial bj-event-${id}`}>
    <div className="bj-event-page">
      <Heading>{event.title||t[id]}</Heading>
      <div className={`bj-event-vignette${photo?' bj-event-customer-photo':''}`} data-bj-reveal="photo">
        {photo?<Photo src={photo.src} alt={photo.alt||event.venue}/>:<img src={asset(`events/bleuet-${id}-garden-v3`)} width="1000" height={id==='akad'?661:662} alt="" aria-hidden="true" loading="lazy" decoding="async"/>}
      </div>
      <div className="bj-event-details">
        <div className="bj-event-date-block" data-bj-reveal="type"><p className="bj-event-date"><time dateTime={event.startISO||config.weddingDate}>{formatDate(event.startISO||config.weddingDate,locale)}</time></p>{event.time&&<p className="bj-event-time">{event.time}</p>}</div>
        <div className="bj-event-location" data-bj-reveal="type"><h3 className="bj-event-venue">{event.venue}</h3>{event.address&&<p className="bj-event-address">{event.address}</p>}</div>
        {(maps||calendar)&&<div className="bj-actions">{maps&&<a className="bj-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}<span aria-hidden="true">&#8599;</span></a>}{calendar&&<a className="bj-text-button" href={calendar} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M5 5h14v16H5ZM5 10h14M8 2v6m8-6v6M9 14h6m-6 3h3"/></svg>{t.calendar}</a>}</div>}
      </div>
    </div>
    {id==='akad'&&<div className="bj-date-keepsake"><WeddingCalendar date={event.startISO||config.weddingDate} locale={locale} timeZone={config.timeZone}/>{children}</div>}
  </div>;
}
