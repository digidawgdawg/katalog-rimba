import {useEffect,useRef,useState} from "react";
import type {InvitationConfig,Locale} from "../../lib/config-types";
import {agendaItems} from "../../lib/presentation.mjs";
import {getCopy} from "../../lib/i18n";
import {Flourish} from "../Ornaments";

type AgendaItem={time:string;title:string};
type LineGeometry={top:number;left:number;height:number};

/** Connect actual marker centres, including wrapped customer text and late-loading fonts. */
export function measureAgendaLine(root:HTMLElement):LineGeometry|null{
  const markers=root.querySelectorAll<HTMLElement>(".fg-agenda-heart");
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
    const observer=typeof ResizeObserver==="undefined"?null:new ResizeObserver(measure);
    observer?.observe(node);window.addEventListener("resize",measure);
    void document.fonts?.ready.then(measure);
    return()=>{active=false;observer?.disconnect();window.removeEventListener("resize",measure);};
  },[items]);
  return <div className="fg-agenda-timeline" ref={root}>
    {items.length>1&&<svg className="fg-agenda-line" viewBox="0 0 1 1" preserveAspectRatio="none" fill="none" aria-hidden="true" style={line?{top:line.top,left:line.left,height:line.height}:undefined}><path className="fg-agenda-ink" pathLength={1} d="M.5 0V1" stroke="currentColor" strokeWidth="1"/></svg>}
    <ol>{items.map((item,index)=><li key={index}>
      {item.time&&<time>{item.time}</time>}
      <span className="fg-agenda-heart" aria-hidden="true"><svg viewBox="0 0 20 18"><path d="M10 17 2 9C-4 2 5-3 10 3c5-6 14-1 8 6Z"/></svg></span>
      <p>{item.title}</p>
    </li>)}</ol>
  </div>;
}

export default function AgendaSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),items=agendaItems(config.rundown).filter(item=>item.title.trim()),inviting=config.turutMengundang.filter(person=>person.name.trim());
  if(!items.length&&!inviting.length)return null;
  return <div className="fg-letter fg-agenda">
    <Flourish/><h2>{items.length?t.rundown:t.inviting}</h2>
    {items.length>0&&<AgendaTimeline items={items}/>}
    {inviting.length>0&&<div className={"fg-inviting"+(items.length?"":" fg-inviting-only")}>
      {items.length>0&&<h3>{t.inviting}</h3>}
      {inviting.map((person,index)=><p key={index}>{person.name}{person.note&&<small>{person.note}</small>}</p>)}
    </div>}
  </div>;
}
