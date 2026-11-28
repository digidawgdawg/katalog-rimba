import InvitationVideo from '../../../../../_shared/components/InvitationVideo';
import {useEffect,useRef,useState} from 'react';
import type {Locale} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {safeUrl} from '../lib/presentation.mjs';

export function Film({src,poster,locale}:{src?:string|null;poster?:string;locale:Locale}){
  const video=useRef<HTMLVideoElement>(null),[failed,setFailed]=useState(false),t=getCopy(locale),url=safeUrl(src,true);
  useEffect(()=>{const node=video.current;if(!node)return;setFailed(false);
    const pause=()=>{if(document.hidden)node.pause();};
    const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{if(!entries.some(entry=>entry.isIntersecting))node.pause();},{root:node.closest('[data-scroll-reader]'),threshold:.05});
    observer?.observe(node);document.addEventListener('visibilitychange',pause);
    return()=>{node.pause();document.dispatchEvent(new CustomEvent('invitation-video-stop'));observer?.disconnect();document.removeEventListener('visibilitychange',pause);};
  },[url]);
  if(!url)return null;
  const stop=()=>document.dispatchEvent(new CustomEvent('invitation-video-stop'));
  return <div className="co-film"><InvitationVideo key={url} ref={video} src={url} poster={safeUrl(poster,true)||undefined} controls playsInline preload="metadata" aria-label={t.video} onPlay={()=>document.dispatchEvent(new CustomEvent('invitation-video-play'))} onPause={stop} onEnded={stop} onEmptied={stop} onError={()=>{setFailed(true);stop();}}/>{failed&&<div role="alert"><p>{t.filmError}</p><button type="button" className="co-text-button" onClick={()=>{setFailed(false);video.current?.load();}}>{t.reload}</button></div>}</div>;
}
