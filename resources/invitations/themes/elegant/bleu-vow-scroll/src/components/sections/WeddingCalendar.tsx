import type { Locale } from "../../lib/config-types";
import { weddingCalendar } from "../../../../../../_shared/lib/wedding-calendar.mjs";
export default function WeddingCalendar({date,locale,timeZone}:{date:string;locale:Locale;timeZone:string}) {
 const calendar=weddingCalendar(date,locale,timeZone);
 if(!calendar)return null;
 const labels=locale==="id"?["Min","Sen","Sel","Rab","Kam","Jum","Sab"]:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
 return <div className="bv-calendar"><table aria-label={calendar.month}><caption>{calendar.month}</caption><thead><tr>{labels.map((label,index)=><th scope="col" key={index}>{label}</th>)}</tr></thead><tbody>{calendar.weeks.map((week,index)=><tr key={index}>{week.map((day,column)=><td key={column}>{day&&<span className={day===calendar.day?"bv-wedding-day":undefined} aria-label={day===calendar.day?(locale==="id"?"Hari pernikahan":"Wedding day"):undefined}>{day}</span>}</td>)}</tr>)}</tbody></table><p>{locale==="id"?"Satu tanggal, awal selamanya.":"One date, the beginning of forever."}</p></div>;
}
