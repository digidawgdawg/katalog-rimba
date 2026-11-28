import { useEffect, useRef, useState } from "react";
import type { Locale } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { safeUrl } from "../lib/presentation.mjs";

export default function MusicPlayer({src,title,locale}:{src:string;title?:string;locale:Locale}){
  const t=getCopy(locale),audio=useRef<HTMLAudioElement>(null),url=safeUrl(src,true);
  const [playing,setPlaying]=useState(false),[failed,setFailed]=useState(false);
  useEffect(()=>{const node=audio.current;if(!node||!url)return;setPlaying(false);setFailed(false);const play=()=>{node.play().catch(()=>setFailed(true));};const pause=()=>node.pause();const visibility=()=>{if(document.hidden)pause();};document.addEventListener("invitation-open",play,{once:true});document.addEventListener("invitation-video-play",pause);document.addEventListener("visibilitychange",visibility);return()=>{pause();document.removeEventListener("invitation-open",play);document.removeEventListener("invitation-video-play",pause);document.removeEventListener("visibilitychange",visibility);};},[url]);
  if(!url)return <span className="enr-music-spacer"/>;
  return <div className="enr-music"><audio ref={audio} src={url} loop preload="none" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>{setPlaying(false);setFailed(true);}}/><button type="button" title={title||t.music} aria-label={playing?t.musicPause:t.musicPlay} aria-pressed={playing} onClick={()=>{const node=audio.current;if(!node)return;if(!node.paused)node.pause();else node.play().then(()=>setFailed(false)).catch(()=>setFailed(true));}}><span aria-hidden="true">{playing?"Ⅱ":"♪"}</span></button>{failed&&<small role="status">{t.musicError}</small>}</div>;
}
