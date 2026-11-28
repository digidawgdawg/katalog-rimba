import InvitationVideo from '../../../../../../_shared/components/InvitationVideo';
import { useEffect, useRef, useState } from "react";
import type { Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import {RoseStem} from "../RoseraieArt";

export default function VideoSection({src,poster,locale,mode}:{src?:string|null;poster?:string;locale:Locale;mode:Mode}){
  const t=getCopy(locale),video=useRef<HTMLVideoElement>(null),[failed,setFailed]=useState(false),url=safeUrl(src,true);
  useEffect(()=>{const node=video.current;if(!node||!url)return;setFailed(false);const pause=()=>{if(document.hidden)node.pause();};const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)node.pause();}},{root:node.closest("[data-scroll-reader]"),threshold:0}):null;observer?.observe(node);document.addEventListener("visibilitychange",pause);return()=>{node.pause();observer?.disconnect();document.removeEventListener("visibilitychange",pause);};},[url]);
  return <div className="rs-section-inner rs-video"><p className="rs-eyebrow">{locale==="en"?"Our moving memories":"Kenangan dalam gerak"}</p><h2>{t.video}</h2>{url?<>
    <figure className="rs-film"><div className="rs-video-frame"><RoseStem kind="blossom" className="rs-film-rose"/><RoseStem kind="sweetpea" className="rs-film-sprig"/>
      <InvitationVideo ref={video} controls playsInline preload="metadata" src={url} poster={safeUrl(poster,true)||undefined} onLoadedMetadata={event=>{const node=event.currentTarget;if(node.videoWidth&&node.videoHeight)node.style.setProperty("aspect-ratio",node.videoWidth+" / "+node.videoHeight);}} onPlay={()=>document.dispatchEvent(new CustomEvent("invitation-video-play"))} onError={()=>setFailed(true)}><a href={url}>{t.videoOpen}</a></InvitationVideo>
    </div><figcaption>{locale==="en"?"A little of us. A lifetime to remember.":"Sepotong kisah, untuk dikenang selamanya."}</figcaption></figure>
    {mode==="catalog"&&<p className="rs-form-note">{t.filmDemo}</p>}{failed&&<div role="alert"><p>{t.filmError}</p><button className="rs-button" type="button" onClick={()=>{setFailed(false);video.current?.load();}}>{t.reload}</button></div>}</>:<p>{t.filmEmpty}</p>}</div>;
}
