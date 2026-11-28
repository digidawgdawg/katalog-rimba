import { useEffect, useRef } from "react";
import { safeUrl } from "../lib/presentation.mjs";

export default function MusicPlayer({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null), url = safeUrl(src,true);
  useEffect(() => {
    const node=audio.current; if (!node || !url) return;
    const play=()=>{node.play().catch(()=>{});};
    const pause=()=>node.pause();const visibility=()=>{if(document.hidden)node.pause();};
    document.addEventListener("invitation-open",play,{once:true});document.addEventListener("invitation-video-play",pause);document.addEventListener("visibilitychange",visibility);
    return ()=>{node.pause();document.removeEventListener("invitation-open",play);document.removeEventListener("invitation-video-play",pause);document.removeEventListener("visibilitychange",visibility);};
  },[url]);
  if(!url)return null;
  return <audio ref={audio} src={url} loop preload="none"/>;
}
