import InvitationVideo from '../../../../../../_shared/components/InvitationVideo';
import { useEffect, useRef, useState } from "react";
import type { Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import { Heading } from "../Stationery";

export default function VideoSection({src,poster,locale,mode}:{src?:string|null;poster?:string;locale:Locale;mode:Mode}) {
  const video=useRef<HTMLVideoElement>(null),[failed,setFailed]=useState(false),t=getCopy(locale),url=safeUrl(src,true);
  useEffect(()=>{
    const node=video.current;
    if(!node)return;
    setFailed(false);
    const observer=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(entries=>{if(!entries.some(entry=>entry.isIntersecting))node.pause();},{root:node.closest("[data-scroll-reader]"),threshold:0.05});
    observer?.observe(node);
    const pause=()=>{if(document.hidden)node.pause();};
    document.addEventListener("visibilitychange",pause);
    return()=>{node.pause();document.dispatchEvent(new CustomEvent("invitation-video-stop"));observer?.disconnect();document.removeEventListener("visibilitychange",pause);};
  },[url]);
  const stopped=()=>document.dispatchEvent(new CustomEvent("invitation-video-stop"));
  return <div className="mb-slide-content mb-video"><Heading>{t.video}</Heading>{url?<><div className="mb-film-frame"><InvitationVideo key={url} ref={video} controls playsInline preload="metadata" src={url} poster={safeUrl(poster,true)||undefined} onPlay={()=>document.dispatchEvent(new CustomEvent("invitation-video-play"))} onPause={stopped} onEnded={stopped} onError={()=>{setFailed(true);stopped();}}><a href={url}>{t.videoOpen}</a></InvitationVideo></div>{mode==="catalog"&&<p className="mb-demo-note">{t.filmDemo}</p>}{failed&&<div role="alert"><p>{t.filmError}</p><button type="button" className="mb-text-button" onClick={()=>{setFailed(false);video.current?.load();}}>{t.reload}</button></div>}<a className="mb-text-button" href={url} target="_blank" rel="noopener noreferrer">{t.videoOpen} ↗</a></>:<p>{t.filmEmpty}</p>}</div>;
}
