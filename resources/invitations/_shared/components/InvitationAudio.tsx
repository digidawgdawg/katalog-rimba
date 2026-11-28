import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
export type InvitationMusic = {src:string;file:string;title?:string;artist?:string};
import { safeUrl } from "../lib/invitation-presentation.mjs";

type AudioControl={playing:boolean;muted:boolean;time:number;duration:number;failed:boolean;available:boolean;toggle:()=>void;mute:()=>void;seek:(value:number)=>void};
const Context=createContext<AudioControl|null>(null);
export const useAudio=()=>useContext(Context);

/** One media element, shared by the cover card and the small navigation control. */
export default function AudioProvider({music,children}:{music:InvitationMusic;children:ReactNode}) {
  const audio=useRef<HTMLAudioElement>(null),[playing,setPlaying]=useState(false),[muted,setMuted]=useState(false),[time,setTime]=useState(0),[duration,setDuration]=useState(0),[failed,setFailed]=useState(false);
  const url=safeUrl(music.src||music.file,true);
  async function play(){const node=audio.current;if(!node||!url)return;try{setFailed(false);await node.play();}catch{setPlaying(false);setFailed(true);}}
  useEffect(()=>{
    const node=audio.current;if(!node)return;setPlaying(false);setTime(0);setDuration(0);setFailed(false);node.load();
    const pause=()=>node.pause(),hide=()=>{if(document.hidden)pause();};
    const open=()=>{void play();};
    document.addEventListener("invitation-open",open);document.addEventListener("invitation-video-play",pause);document.addEventListener("visibilitychange",hide);
    return()=>{node.pause();document.removeEventListener("invitation-open",open);document.removeEventListener("invitation-video-play",pause);document.removeEventListener("visibilitychange",hide);};
  },[url]);
  const control:AudioControl={playing,muted,time,duration,failed,available:!!url,toggle:()=>{if(playing)audio.current?.pause();else void play();},mute:()=>{if(audio.current){audio.current.muted=!muted;setMuted(!muted);}},seek:value=>{if(audio.current&&duration>0&&Number.isFinite(value)){audio.current.currentTime=Math.max(0,Math.min(duration,value));setTime(audio.current.currentTime);}}};
  return <Context.Provider value={control}>{url&&<audio ref={audio} src={url} loop preload="metadata" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onTimeUpdate={()=>setTime(audio.current?.currentTime??0)} onLoadedMetadata={()=>{const value=audio.current?.duration??0;setDuration(Number.isFinite(value)?value:0);}} onError={()=>{setPlaying(false);setFailed(true);}}/>}{children}</Context.Provider>;
}

export function PlayIcon({playing}:{playing:boolean}) {
  return <svg viewBox="0 0 24 24" width={22} height={22} fill="currentColor" aria-hidden="true">{playing?<path d="M6 4h4v16H6zm8 0h4v16h-4z"/>:<path d="m7 3 15 9-15 9z"/>}</svg>;
}
