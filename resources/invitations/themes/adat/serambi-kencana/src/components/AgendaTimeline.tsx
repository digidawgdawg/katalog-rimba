import {useEffect,useRef,useState,type CSSProperties} from "react";
import {agendaStroke} from "../lib/agenda-stroke.mjs";
export default function AgendaTimeline({items}:{items:{time:string;title:string}[]}){
  const list=useRef<HTMLOListElement>(null),[line,setLine]=useState(()=>agendaStroke(items.map((_,index)=>13.5+index*90)));
  useEffect(()=>{
    const node=list.current;if(!node)return;
    const rows=[...node.children] as HTMLElement[];
    const measure=()=>{const next=agendaStroke(rows.map(row=>row.offsetTop+13.5));setLine(previous=>previous.height===next.height&&previous.delays.join()===next.delays.join()?previous:next);};
    measure();const observer=typeof ResizeObserver==="undefined"?null:new ResizeObserver(measure);
    observer?.observe(node);rows.forEach(row=>observer?.observe(row));return()=>observer?.disconnect();
  },[items]);
  return <div className="sk-agenda-timeline" data-sk-draw="timeline" style={{"--sk-ink-time":`${line.duration}ms`} as CSSProperties}>
    <svg className="sk-agenda-stroke" viewBox={`0 0 9 ${line.height}`} preserveAspectRatio="none" aria-hidden="true" style={{height:line.height}}><path d={line.path} pathLength="1" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/></svg>
    <ol ref={list}>{items.map((item,index)=><li key={index}><span className="sk-agenda-marker" aria-hidden="true" style={{"--sk-point-at":`${line.delays[index]??0}ms`} as CSSProperties}/><div>{item.time&&<time>{item.time}</time>}<p>{item.title}</p></div></li>)}</ol>
  </div>;
}
