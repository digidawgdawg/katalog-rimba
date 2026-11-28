import { useEffect, useState } from "react";
import type { Locale } from "../../lib/config-types";
import { countdown } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";

export default function Countdown({date,locale}:{date:string;locale:Locale}){
  const t=getCopy(locale),[remaining,setRemaining]=useState<number[]|null>(null);
  useEffect(()=>{let timer:ReturnType<typeof setInterval>|undefined;const update=()=>setRemaining(countdown(date));const reset=()=>{clearInterval(timer);if(!document.hidden){update();timer=setInterval(update,1000);}};reset();document.addEventListener("visibilitychange",reset);return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",reset);};},[date]);
  return remaining?<div className="sg-countdown" aria-label={t.countdown}>{remaining.every(value=>value===0)?<p>{t.elapsed}</p>:remaining.map((value,index)=><div key={index}><strong>{String(value).padStart(2,"0")}</strong><span>{[t.days,t.hours,t.minutes,t.seconds][index]}</span></div>)}</div>:null;
}
