import {weddingMonth} from '../lib/presentation.mjs';
import type {Locale} from '../lib/config-types';

export default function WeddingCalendar({date,locale,timeZone}:{date:string;locale:Locale;timeZone:string}){
  const month=weddingMonth(date,locale,timeZone);if(!month)return null;
  return <div className="bj-calendar" data-bj-reveal="type" aria-label={locale==='en'?'Wedding calendar':'Kalender pernikahan'}>
    <p>{month.month}</p>
    <div className="bj-calendar-weekdays" aria-hidden="true">{month.weekdays.map((day:string)=><small key={day}>{day}</small>)}</div>
    <ol>{month.days.map((day,index)=><li key={day?.iso||index} aria-current={day?.selected?'date':undefined}>{day&&<time dateTime={day.iso}>{day.number}</time>}</li>)}</ol>
  </div>;
}
