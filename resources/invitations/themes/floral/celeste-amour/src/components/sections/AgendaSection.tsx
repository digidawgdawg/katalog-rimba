import { useEffect, useRef } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { agendaItems } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Garland } from "../Ornaments";

export default function AgendaSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const list=useRef<HTMLOListElement>(null),items=agendaItems(config.rundown),t=getCopy(locale);
  const key=JSON.stringify(items);
  useEffect(()=>{
    const node=list.current,line=node?.querySelector<SVGElement>("[data-rundown-line]");
    if(!node||!line)return;
    const measure=()=>{
      const markers=[...node.querySelectorAll<HTMLElement>("[data-rundown-marker]")];
      if(!markers.length)return;
      const bounds=node.getBoundingClientRect(),first=markers[0].getBoundingClientRect(),last=markers.at(-1)!.getBoundingClientRect();
      line.style.top=`${first.top-bounds.top+first.height/2}px`;
      line.style.height=`${Math.max(1,last.top-first.top)}px`;
    };
    measure();const resize=typeof ResizeObserver==="undefined"?null:new ResizeObserver(measure);resize?.observe(node);
    return()=>resize?.disconnect();
  },[key]);
  return <div className="ca-letter ca-agenda"><Garland/><h2>{locale==="en"?"The day's little moments":"Rangkaian hari bahagia"}</h2>
    {items.length>0&&<ol className="ca-rundown" ref={list}>
      <svg className="ca-rundown-line" data-rundown-line viewBox="0 0 2 100" preserveAspectRatio="none" aria-hidden="true"><path className="ca-rundown-path" pathLength={1} d="M1 0V100" fill="none" stroke="currentColor" strokeWidth="1"/></svg>
      {items.map((item,index)=><li key={index}><time>{item.time}</time><span className="ca-rundown-marker" data-rundown-marker aria-hidden="true"/><p>{item.title}</p></li>)}
    </ol>}
    {config.turutMengundang.length>0&&<div className="ca-inviting"><h3>{t.inviting}</h3>{config.turutMengundang.map((person,index)=><p key={index}>{person.name}{person.note&&<small>{person.note}</small>}</p>)}</div>}
  </div>;
}
