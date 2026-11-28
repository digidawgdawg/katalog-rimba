import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,calendarUrl,safeUrl} from '../../lib/presentation.mjs';
import {SectionHeading,HeartLine,FramedPhoto} from '../Ornaments';
import Calendar from './WeddingCalendar';
export default function EventSection({config,id,locale}:{config:InvitationConfig;id:'akad'|'resepsi';locale:Locale}){
 const event=config.events[id],en=locale==='en',map=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
 return <div className={'cr-section-inner cr-event cr-event-'+id}><SectionHeading title={event.title||(id==='akad'?(en?'The ceremony':'Akad nikah'):(en?'The celebration':'Resepsi'))}/><div className="cr-event-ticket"><p>{event.day}</p><time dateTime={event.startISO||undefined}>{event.date||formatDate(config.weddingDate,locale)}</time><strong>{event.time}</strong><HeartLine/><h3>{event.venue}</h3><p className="cr-event-address">{event.address}</p><div className="cr-event-actions">{map&&<a className="cr-button" href={map} target="_blank" rel="noopener noreferrer">{en?'View location':'Lihat lokasi'}</a>}{calendar&&<a className="cr-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{en?'Save the date':'Simpan tanggal'}</a>}</div></div>{event.photo&&<FramedPhoto src={event.photo} alt={event.venue}/>}{id==='akad'&&<Calendar date={event.startISO||config.weddingDate} locale={locale} timeZone={config.timeZone}/>}</div>;
}
