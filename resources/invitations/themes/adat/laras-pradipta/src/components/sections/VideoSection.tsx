import InvitationVideo from '../../../../../../_shared/components/InvitationVideo';
import { useEffect, useRef, useState } from "react";
import type { Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import HeritageMediaFrame from "../HeritageMediaFrame";
import {SectionHeading} from "../Ornaments";

export default function VideoSection({src,poster,locale,mode}:{src?:string|null;poster?:string;locale:Locale;mode:Mode}){
  const t=getCopy(locale),video=useRef<HTMLVideoElement>(null),[failed,setFailed]=useState(false),url=safeUrl(src,true);
  useEffect(()=>{const node=video.current;if(!node||!url)return;setFailed(false);const pause=()=>{if(document.hidden)node.pause();};const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)node.pause();}},{root:node.closest("[data-scroll-reader]"),threshold:0}):null;observer?.observe(node);document.addEventListener("visibilitychange",pause);return()=>{node.pause();observer?.disconnect();document.removeEventListener("visibilitychange",pause);};},[url]);
  return <div className="lp-section-inner lp-video"><SectionHeading title={t.video}/>{url?<><HeritageMediaFrame kind="film"><InvitationVideo ref={video} controls playsInline preload="none" src={url} poster={safeUrl(poster,true)||undefined} onPlay={()=>document.dispatchEvent(new CustomEvent("invitation-video-play"))} onError={()=>setFailed(true)}><a href={url}>{t.videoOpen}</a></InvitationVideo></HeritageMediaFrame>{mode==="catalog"&&<p className="lp-form-note">{t.filmDemo}</p>}{failed&&<div role="alert"><p>{t.filmError}</p><button className="lp-button" type="button" onClick={()=>{setFailed(false);video.current?.load();}}>{t.reload}</button></div>}</>:<p>{t.filmEmpty}</p>}</div>;
}
