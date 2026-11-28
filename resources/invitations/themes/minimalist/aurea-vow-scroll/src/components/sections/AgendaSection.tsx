import {useEffect,useRef,useState} from 'react';
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { agendaItems } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { SectionHeading } from "../Ornaments";

type AgendaItem={time:string;title:string};
type LineGeometry={top:number;left:number;height:number};

/** Use the real marker positions so long customer text does not stretch the connector past the final event. */
export function measureAgendaLine(root:HTMLElement):LineGeometry|null{
  const markers=root.querySelectorAll<HTMLElement>('.av-agenda-marker');
  if(markers.length<2)return null;
  const box=root.getBoundingClientRect(),first=markers[0].getBoundingClientRect(),last=markers[markers.length-1].getBoundingClientRect();
  const start=first.top+first.height/2,end=last.top+last.height/2;
  if(box.width<=0||first.height<=0||end<=start)return null;
  return {top:start-box.top,left:first.left+first.width/2-box.left-.5,height:end-start};
}

export function AgendaTimeline({items}:{items:AgendaItem[]}){
  const root=useRef<HTMLDivElement>(null),[line,setLine]=useState<LineGeometry|null>(null);
  useEffect(()=>{
    const node=root.current;if(!node||items.length<2)return;
    let active=true;
    const measure=()=>{
      if(!active)return;
      const next=measureAgendaLine(node);
      setLine(previous=>previous?.top===next?.top&&previous?.left===next?.left&&previous?.height===next?.height?previous:next);
    };
    measure();
    const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);
    observer?.observe(node);window.addEventListener('resize',measure);
    void document.fonts?.ready.then(measure);
    return()=>{active=false;observer?.disconnect();window.removeEventListener('resize',measure);};
  },[items]);
  return <div className="av-agenda-timeline" ref={root}>
    {items.length>1&&<svg className="av-agenda-line" viewBox="0 0 1 1" preserveAspectRatio="none" fill="none" aria-hidden="true" style={line?{top:line.top,left:line.left,height:line.height}:undefined}><path className="av-agenda-ink" pathLength={1} d="M.5 0V1" stroke="currentColor" strokeWidth="1"/></svg>}
    <ol>{items.map((item,index)=><li key={index}><span className="av-agenda-marker" aria-hidden="true"/><div className="av-agenda-entry">{item.time&&<time>{item.time}</time>}<p>{item.title}</p></div></li>)}</ol>
  </div>;
}

export default function AgendaSection({ config, locale }: { config: InvitationConfig; locale: Locale }) {
  const t = getCopy(locale);
  const items = agendaItems(config.rundown).filter(item => item.title.trim());
  const inviting = config.turutMengundang.filter(person => person.name.trim());
  if (!items.length && !inviting.length) return null;

  return <div className="av-section-inner av-agenda">
    <SectionHeading title={items.length ? t.rundown : t.inviting}/>
    {items.length > 0 && <AgendaTimeline items={items}/>}
    {inviting.length > 0 && <div className={`av-inviting${items.length ? "" : " av-inviting-only"}`}>
      {items.length > 0 && <h3>{t.inviting}</h3>}
      {inviting.map((person, index) => <p key={index}>{person.name}{person.note && <small>{person.note}</small>}</p>)}
    </div>}
  </div>;
}
