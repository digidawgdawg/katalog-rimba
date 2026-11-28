import { useEffect, useState } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { calendarUrl, countdown, formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Heading } from "../Stationery";

export default function CountdownSection({ config, locale }: { config: InvitationConfig; locale: Locale }) {
  const t=getCopy(locale), [remaining,setRemaining]=useState<number[]|null>(null);
  useEffect(()=>{
    let timer: ReturnType<typeof setInterval>|undefined;
    const update=()=>setRemaining(countdown(config.weddingDate));
    const restart=()=>{clearInterval(timer);if(!document.hidden){update();timer=setInterval(update,1000);}};
    restart();document.addEventListener("visibilitychange",restart);
    return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",restart);};
  },[config.weddingDate]);
  const url=calendarUrl(config.events.akad,config.couple), elapsed=remaining?.every(value=>value===0);
  return <div className="mb-slide-content mb-countdown-slide"><Heading>{t.countdown}</Heading><p className="mb-date-display">{formatDate(config.weddingDate,locale)}</p>{remaining ? elapsed ? <p>{t.elapsed}</p> : <div className="mb-countdown" aria-label={t.countdown}>{remaining.map((value,index)=><div key={index}><strong>{String(value).padStart(2,"0")}</strong><span>{[t.days,t.hours,t.minutes,t.seconds][index]}</span></div>)}</div> : <p>{t.datePending}</p>}{url&&<a className="mb-button" href={url} target="_blank" rel="noopener noreferrer">{t.calendar} ↗</a>}</div>;
}
