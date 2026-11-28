import type {Locale} from '../lib/config-types';
import {weddingWeek} from '../lib/presentation.mjs';
export default function WeddingWeek({date,locale}:{date:string;locale:Locale}){
  const week=weddingWeek(date,locale);if(!week)return null;
  return <div className="al-wedding-week" data-al-reveal="type" aria-label={locale==='en'?'Wedding week':'Pekan pernikahan'}><p>{week.month}</p><ol>{week.days.map(day=><li key={day.iso} aria-current={day.selected?'date':undefined}><small>{day.weekday}</small><time dateTime={day.iso}>{day.number}</time></li>)}</ol></div>;
}
