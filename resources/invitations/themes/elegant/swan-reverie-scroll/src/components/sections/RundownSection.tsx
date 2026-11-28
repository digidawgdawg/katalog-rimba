import {useEffect,useRef,useState,type CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {rundownLine} from '../../lib/rundown-line.mjs';
import {Heading} from '../Stationery';

function AgendaTimeline({items}:{items:InvitationConfig['rundown']['akad']}){
  const list=useRef<HTMLOListElement>(null);
  const [line,setLine]=useState(()=>rundownLine(items.map((_,index)=>13.5+index*105)));
  useEffect(()=>{
    const node=list.current;if(!node)return;
    const rows=[...node.children] as HTMLElement[];
    const measure=()=>{
      const next=rundownLine(rows.map(row=>row.offsetTop+13.5));
      setLine(previous=>previous.path===next.path?previous:next);
    };
    measure();
    const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);
    observer?.observe(node);rows.forEach(row=>observer?.observe(row));
    return()=>observer?.disconnect();
  },[items]);
  return <div className="sr-agenda-track" data-sr-reveal="timeline" style={{'--sr-ink-time':`${line.durationMs}ms`} as CSSProperties}>
    <svg className="sr-agenda-line" viewBox={`0 0 42 ${line.height}`} preserveAspectRatio="none" aria-hidden="true" style={{height:line.height}}>
      <path className="sr-ink-stroke" d={line.path} pathLength="1" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
    </svg>
    <ol ref={list} className="sr-winding-agenda">{items.map((item,index)=><li key={index}>
      <i className="sr-agenda-dot" aria-hidden="true" style={{'--sr-dot-at':`${line.markers[index]?.delayMs??0}ms`} as CSSProperties}/>
      <time data-sr-reveal="agenda">{item.time}</time><span data-sr-reveal="agenda">{item.title}</span>
    </li>)}</ol>
  </div>;
}

export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  return <div className="sr-sheet sr-rundown"><Heading>{t.rundown}</Heading>{(['akad','resepsi'] as const).map(group=>config.rundown[group].length>0&&<section key={group} className="sr-itinerary">
    <h3 data-sr-reveal="type">{config.events[group].title||t[group]}</h3>
    <AgendaTimeline items={config.rundown[group]}/>
  </section>)}</div>;
}
