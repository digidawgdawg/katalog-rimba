import type { InvitationConfig, Locale } from "../../lib/config-types";
import { agendaItems } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { DoubleHappiness, FloralCorners, GreekKey, Peonies, SectionTitle, SeigaihaFan, motionProps } from "../Ornaments";

/** Stable time order; an untimed line stays right after the timed line it was written under. */
function chronological(items:{time:string;title:string}[]) {
  let previous=-1;
  return items.map((item,index)=>{const match=/^(\d{1,2})[.:](\d{2})/.exec(item.time);if(match)previous=Number(match[1])*60+Number(match[2]);return {item,key:previous,index};})
    .sort((a,b)=>a.key-b.key||a.index-b.index).map(entry=>entry.item);
}

/** Agenda grouped by event, sorted by time. Nothing is invented for families who leave it empty. */
export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  const groups=(["akad","resepsi"] as const).map(id=>({id,title:config.events[id].title||(id==="akad"?t.akad:t.eventsTitle),items:chronological(agendaItems({akad:config.rundown[id],resepsi:[]}))})).filter(group=>group.items.length);
  const people=config.turutMengundang.filter(person=>person.name.trim());
  if(!groups.length&&!people.length)return null;
  return <div className="eh-rundown">
    {/* Reference "Rundown": title and card fade-up 1200/500, fans zoom-out 3000 at 700/1200,
        flower clusters zoom-in 1900 at 800/1300, 1300/1800 and zoom-in-up 1900 at 1800/2300. */}
    <SectionTitle title={t.extras} lead={groups.length?t.rundownTitle:undefined} reveal="fade-up" duration={1200}/>
    {groups.map(group=><div key={group.id} className="eh-timeline-wrap">
      <SeigaihaFan className="eh-timeline-fan eh-timeline-fan-start" reveal="zoom-out" duration={3000} delay={700}/>
      <SeigaihaFan className="eh-timeline-fan eh-timeline-fan-end" reveal="zoom-out" duration={3000} delay={1200}/>
      <article className="eh-timeline" {...motionProps({reveal:"fade-up",duration:1200,delay:500})}>
        <GreekKey className="eh-timeline-key"/>
        <span className="eh-timeline-medallion" aria-hidden="true"><DoubleHappiness/></span>
        <h3>{group.title}</h3>
        <ol>{group.items.map((item,index)=><li key={index}><time>{item.time||"—"}</time><p>{item.title}</p></li>)}</ol>
        <p className="eh-timeline-zone">{t.timezone}</p>
      </article>
      <Peonies className="eh-timeline-peonies" reveal="zoom-in" duration={1900} delay={800} gap={500}/>
      <FloralCorners className="eh-timeline-florals" duration={1900} delay={1800} gap={500}/>
    </div>)}
    {people.length>0&&<div className="eh-inviting"><h3>{t.inviting}</h3>{people.map((person,index)=><p key={index}>{person.name}{person.note&&<small>{person.note}</small>}</p>)}</div>}
  </div>;
}
