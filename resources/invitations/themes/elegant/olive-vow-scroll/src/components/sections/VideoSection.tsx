import InvitationVideo from '../../../../../../_shared/components/InvitationVideo';
import { useEffect, useRef, useState } from "react";
import type { Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";

export default function VideoSection({src,poster,locale,mode}:{src?:string|null;poster?:string;locale:Locale;mode:Mode}){
  const t=getCopy(locale),video=useRef<HTMLVideoElement>(null),[failed,setFailed]=useState(false),url=safeUrl(src,true);
  useEffect(()=>{const node=video.current;if(!node||!url)return;setFailed(false);const pause=()=>{if(document.hidden)node.pause();};const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)node.pause();}},{root:node.closest("[data-scroll-reader]"),threshold:0}):null;observer?.observe(node);document.addEventListener("visibilitychange",pause);return()=>{node.pause();document.dispatchEvent(new CustomEvent("invitation-video-stop"));observer?.disconnect();document.removeEventListener("visibilitychange",pause);};},[url]);
  const stopped=()=>document.dispatchEvent(new CustomEvent("invitation-video-stop"));
  return <div className="ov-section-inner ov-video"><h2 data-ol-reveal="type">{t.video}</h2>{url?<><InvitationVideo ref={video} controls playsInline preload="none" src={url} poster={safeUrl(poster,true)||undefined} onPlay={()=>document.dispatchEvent(new CustomEvent("invitation-video-play"))} onPause={stopped} onEnded={stopped} onError={()=>{setFailed(true);stopped();}}><a href={url}>{t.videoOpen}</a></InvitationVideo>{mode==="catalog"&&<p className="ov-form-note">{t.filmDemo}</p>}{failed&&<div role="alert"><p>{t.filmError}</p><button className="ov-button" type="button" onClick={()=>{setFailed(false);video.current?.load();}}>{t.reload}</button></div>}</>:<p>{t.filmEmpty}</p>}</div>;
}
