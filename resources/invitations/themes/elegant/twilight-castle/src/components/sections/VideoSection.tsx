"use client";
import {useEffect,useRef,useState} from "react";
import InvitationVideo from "../../../../../../_shared/components/InvitationVideo";
import TwilightTitle from "@/components/shared/TwilightTitle";
import RoyalCrest from "@/components/shared/RoyalCrest";
import SceneBackground from "@/components/shared/SceneBackground";
import Stardust from "@/components/shared/Stardust";
import {safeRoyalPhoto} from "@/lib/royal-photo";
import {safeUrl} from "../../../../../../_shared/lib/invitation-presentation.mjs";
export default function VideoSection({src,poster}:{src?:string|null;poster?:string}){
 const url=safeUrl(src,true),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0),video=useRef<HTMLVideoElement>(null);
 useEffect(()=>{setFailed(false);const node=video.current;if(!node)return;const pause=()=>{if(document.hidden)node.pause();};const observer=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(entries=>{if(!entries.some(entry=>entry.isIntersecting))node.pause();},{root:node.closest("[data-scroll-reader]"),threshold:0});observer?.observe(node);document.addEventListener("visibilitychange",pause);return()=>{node.pause();observer?.disconnect();document.removeEventListener("visibilitychange",pause);};},[url,attempt]);
 return <section id="video" className="snap-section flow-section twilight-royal-scene twilight-royal-film"><SceneBackground scrim={.56} edgeFade/><Stardust count={14}/><div className="twilight-royal-content"><header className="twilight-royal-heading" data-twilight-reveal="heading"><RoyalCrest/><TwilightTitle>Film Kami</TwilightTitle></header><div className="twilight-film-frame" data-twilight-reveal="film">{url?<InvitationVideo ref={video} key={url+attempt} className="twilight-film-player" src={url} poster={safeRoyalPhoto(poster)} controls playsInline preload="metadata" onPlay={()=>document.dispatchEvent(new CustomEvent("invitation-video-play"))} onError={()=>setFailed(true)}/>:<div className="twilight-film-empty"><RoyalCrest/><p>Video akan hadir untuk melengkapi cerita kami.</p></div>}</div>{failed&&<div className="twilight-film-error" role="alert"><p>Video belum dapat diputar. Silakan coba kembali.</p><button type="button" onClick={()=>{setFailed(false);setAttempt(value=>value+1);}}>Coba kembali</button></div>}<p className="twilight-film-caption" data-twilight-reveal="copy" data-twilight-step="1">Momen yang kami simpan, untuk dikenang bersama.</p></div></section>;
}
