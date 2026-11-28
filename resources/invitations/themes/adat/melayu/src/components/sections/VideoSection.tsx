import InvitationVideo from '../../../../../../_shared/components/InvitationVideo';
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import { youtubeVideoId } from "../../../../../../_shared/lib/youtube-video.mjs";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { asset, Ornament, Section } from "../Decor";

type FilmState = "ready" | "starting" | "playing" | "paused" | "ended" | "error";

export function watchVideoVisibility(node:HTMLVideoElement,host:Window & typeof globalThis=window){
  const observer=typeof host.IntersectionObserver==="undefined"?null:new host.IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.target===node&&(!entry.isIntersecting||entry.intersectionRatio<.08)))node.pause();
  },{root:node.closest("[data-scroll-reader]"),threshold:.08});
  observer?.observe(node);
  const hide=()=>{if(host.document.hidden)node.pause();};
  host.document.addEventListener("visibilitychange",hide);
  return()=>{observer?.disconnect();host.document.removeEventListener("visibilitychange",hide);node.pause();};
}

export default function VideoSection({src,poster,locale,mode,couple}:{src?:string|null;poster?:string;locale:Locale;mode:Mode;couple?:InvitationConfig["couple"]}){
  const video=useRef<HTMLVideoElement>(null),attempt=useRef(0);
  const [state,setState]=useState<FilmState>("ready"),[engaged,setEngaged]=useState(false),[duration,setDuration]=useState(0),[ratio,setRatio]=useState(4/5);
  const en=locale==="en",url=safeUrl(src,true),cover=safeUrl(poster,true);
  const youtube=!!youtubeVideoId(url);
  const title=en?"Our story in motion":"Cerita dalam Gerak",names=[couple?.bride.name,couple?.groom.name].filter(Boolean).join(" & ");
  const durationLabel=duration>0?`${Math.floor(duration/60)}:${String(Math.floor(duration%60)).padStart(2,"0")}`:"";
  const status=state==="playing"?(en?"Now playing":"Sedang diputar"):state==="starting"?(en?"Preparing the film…":"Menyiapkan film…"):state==="paused"?(en?"Paused":"Dijeda"):state==="ended"?(en?"A story to remember":"Cerita untuk dikenang"):(en?"Press play and enjoy our story":"Tekan putar dan nikmati kisah kami");
  const stopped=()=>document.dispatchEvent(new CustomEvent("invitation-video-stop"));

  useEffect(()=>{
    attempt.current++;setState("ready");setEngaged(false);setDuration(0);setRatio(4/5);
    const node=video.current;if(!node)return;
    if(node.readyState>=1){if(node.videoWidth>0&&node.videoHeight>0)setRatio(node.videoWidth/node.videoHeight);if(Number.isFinite(node.duration))setDuration(node.duration);}
    const stopWatching=watchVideoVisibility(node);
    return()=>{attempt.current++;stopWatching();stopped();};
  },[url]);

  async function play(reload=false){
    const node=video.current;if(!node||state==="starting")return;
    const request=++attempt.current;
    if(reload)node.load();else if(node.ended)node.currentTime=0;
    setState("starting");setEngaged(true);
    try{await node.play();if(request===attempt.current&&video.current===node)node.focus({preventScroll:true});}
    catch(error){
      if(request!==attempt.current||video.current!==node)return;
      const aborted=error&&typeof error==="object"&&"name" in error&&error.name==="AbortError";
      setState(aborted?"paused":"error");setEngaged(Boolean(aborted));stopped();
    }
  }

  return <Section dark className="ml-video-section" scene="garden">
    <header className="ml-film-heading"><div className="ml-film-flourish" data-ml-reveal="flowerbed"><Ornament name="melayu-gallery-garland-v5"/></div><h2 className="ml-title" id="ml-film-title" data-ml-reveal="heading">{title}</h2><p id="ml-film-description" data-ml-reveal="copy">{en?"Little moments, made into lasting memories.":"Momen yang ingin kami kenang selamanya."}</p></header>
    {url?<>
      <figure className="ml-film" data-film-state={state} data-video-shape={ratio<1?"portrait":"landscape"} aria-labelledby="ml-film-title" aria-busy={state==="starting"}>
        <div className="ml-film-frame" style={{borderImageSource:`url(${asset("melayu-gallery-frame-v5")})`}}>
          <div className="ml-film-screen" style={{aspectRatio:youtube?undefined:ratio,maxHeight:youtube?'none':undefined} as CSSProperties}>
            <InvitationVideo key={url} ref={video} src={url} poster={cover||undefined} controls={engaged} tabIndex={engaged?0:-1} playsInline preload="metadata" aria-labelledby="ml-film-title" aria-describedby="ml-film-description"
              onLoadedMetadata={event=>{const node=event.currentTarget;if(node.videoWidth>0&&node.videoHeight>0)setRatio(node.videoWidth/node.videoHeight);setDuration(Number.isFinite(node.duration)?node.duration:0);}}
              onPlay={()=>{setEngaged(true);setState("playing");document.dispatchEvent(new CustomEvent("invitation-video-play"));}}
              onPause={event=>{if(!event.currentTarget.error)setState(event.currentTarget.ended?"ended":"paused");stopped();}}
              onEnded={()=>{setState("ended");stopped();}}
              onEmptied={stopped}
              onError={()=>{setState("error");setEngaged(false);stopped();}}>
              <a href={url}>{en?"Open video":"Buka video"}</a>
            </InvitationVideo>
            {!youtube&&(!engaged||state==="ended")&&<button className="ml-film-start" type="button" aria-label={state==="ended"?(en?"Play the film again":"Putar ulang film"):(en?"Play our wedding film":"Putar film pernikahan kami")} onClick={()=>void play(state==="error")}>
              {cover&&<img className="ml-film-poster" src={cover} alt="" aria-hidden="true" loading="lazy" decoding="async" onError={event=>{event.currentTarget.style.display="none";}}/>}
              <span className="ml-film-play-icon" aria-hidden="true"><svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor"><path d="m8 5 11 7-11 7z"/></svg></span><span className="ml-film-play-label">{state==="ended"?(en?"Watch again":"Putar ulang"):(en?"Play the film":"Putar film")}</span>
            </button>}
          </div>
        </div>
        <figcaption className="ml-film-caption"><p className="ml-film-names">{names||(en?"Our wedding film":"Film pernikahan kami")}</p>{durationLabel&&<span className="ml-film-duration" aria-label={`${en?"Duration":"Durasi"} ${durationLabel}`}>{durationLabel}</span>}</figcaption>
      </figure>
      {state==="error"?<div className="ml-film-error" role="alert"><p>{en?"The film could not be played. Please try again or open the video.":"Film belum bisa diputar. Coba lagi atau buka videonya."}</p><button className="ml-button" type="button" onClick={()=>void play(true)}>{en?"Try again":"Coba lagi"}</button></div>:<p className="ml-film-status" role="status">{status}</p>}
      <a className="ml-text-link ml-film-open" href={url} target="_blank" rel="noopener noreferrer" aria-label={en?"Open video in a new tab":"Buka video di tab baru"}>{en?"Open video":"Buka video"}<span aria-hidden="true"> ↗</span></a>
      {mode==="catalog"&&<p className="ml-film-demo">{en?"Illustrative film made from sample photos.":"Film ilustrasi dari foto contoh."}</p>}
    </>:<div className="ml-film-empty"><p>{en?"Your wedding film will appear here.":"Film pernikahan akan ditampilkan di sini."}</p></div>}
  </Section>;
}
