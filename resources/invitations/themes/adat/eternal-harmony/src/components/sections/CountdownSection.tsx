import { useEffect, useMemo, useState } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { buildIcs, countdownState, visibleEvents } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Art, KnotDivider, LineIcon, motionProps } from "../Ornaments";

type State = ReturnType<typeof countdownState>;

/** Ticks from Date.now each second; stops once the day has passed and resyncs when the tab returns. */
export default function CountdownSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale),events=useMemo(()=>visibleEvents(config).map(([,event])=>event),[config]);
  const start=config.weddingDate,end=events.reduce((latest,event)=>Date.parse(event.endISO)>Date.parse(latest)?event.endISO:latest,events[0]?.endISO||config.weddingDate);
  const [state,setState]=useState<State|null>(null);
  useEffect(()=>{
    let timer:ReturnType<typeof setInterval>|undefined;
    const tick=()=>{const next=countdownState(start,end);setState(next);if(next.status!=="upcoming"&&next.status!=="ongoing")clearInterval(timer);};
    const reset=()=>{clearInterval(timer);if(document.hidden)return;tick();timer=setInterval(tick,1000);};
    reset();document.addEventListener("visibilitychange",reset);
    return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",reset);};
  },[start,end]);
  const ics=useMemo(()=>buildIcs(events,config.couple),[events,config.couple]);
  const [href,setHref]=useState("");
  useEffect(()=>{if(!ics||typeof URL.createObjectURL!=="function")return;const url=URL.createObjectURL(new Blob([ics],{type:"text/calendar;charset=utf-8"}));setHref(url);return()=>URL.revokeObjectURL(url);},[ics]);
  const units=state?.status==="upcoming"?[[state.days,t.days],[state.hours,t.hours],[state.minutes,t.minutes],[state.seconds,t.seconds]] as const:null;
  return <div className="eh-countdown">
    {/* Reference "Save the date": block zoom-out 1200, title zoom-in 1000, tiles zoom-out 1200/200 with each unit fade-up 1200 at 100/300/500/700, button and ornament fade-up 1000/800; the mountains close the room with zoom-out 3000/1200. */}
    <Art name="ink-mountains" className="eh-countdown-mountains" reveal="zoom-out" duration={3000} delay={1200}/>
    <h2 {...motionProps({reveal:"zoom-in",duration:1000})}>{t.countdownTitle}</h2>
    <KnotDivider reveal="fade-up" duration={1000} delay={800}/>
    {units?<div className="eh-countdown-grid" role="timer" aria-label={t.countdownTitle} {...motionProps({reveal:"zoom-out",duration:1200,delay:200})}>{units.map(([value,label],index)=><div key={label} {...motionProps({reveal:"fade-up",duration:1200,delay:100+index*200})}><strong>{String(value).padStart(2,"0")}</strong><span>{label}</span></div>)}</div>
      :state?.status==="ongoing"?<p className="eh-countdown-note">{t.ongoing}</p>:state?.status==="finished"?<p className="eh-countdown-note">{t.finished}</p>:<p className="eh-countdown-note">{t.datePending}</p>}
    {href&&state?.status==="upcoming"&&<a className="eh-button eh-button-gold" {...motionProps({reveal:"fade-up",duration:1000,delay:800})} href={href} download="eternal-harmony.ics"><LineIcon kind="calendar"/>{t.calendar}</a>}
  </div>;
}
