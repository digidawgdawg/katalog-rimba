import { useEffect, useRef, useState } from "react";
import InvitationVideo from "../../../../../../_shared/components/InvitationVideo";
import { youtubeVideoId } from "../../../../../../_shared/lib/youtube-video.mjs";
import type { Locale, Mode } from "../../lib/config-types";
import { safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Art, CloudDivider, GreekKey, Lanterns, LineIcon, motionProps } from "../Ornaments";

/** Poster first; the player is created only after the guest taps play. */
export default function FilmSection({src,poster,locale,mode}:{src?:string|null;poster?:string;locale:Locale;mode:Mode}) {
  const t=getCopy(locale),url=safeUrl(src??"",true),cover=safeUrl(poster??"",true),youtube=Boolean(youtubeVideoId(url));
  const [playing,setPlaying]=useState(false),[failed,setFailed]=useState(false),video=useRef<HTMLVideoElement>(null);
  useEffect(()=>{setPlaying(false);setFailed(false);},[url]);
  useEffect(()=>{const node=video.current;if(!node)return;const hide=()=>{if(document.hidden)node.pause();};document.addEventListener("visibilitychange",hide);return()=>{node.pause();document.removeEventListener("visibilitychange",hide);};},[playing]);
  if(!url)return null;
  return <div className="eh-film">
    {/* Reference "Treasured Together": key band zoom-out-down 2500/300, title zoom-out 1000, clouds and lanterns zoom-in 2500 at 400/900,
        flowers zoom-in 2500 at 1200/1700, the film zoom-in 1000 and its caption fade-up 1000. */}
    <span className="eh-film-key" aria-hidden="true" {...motionProps({reveal:"zoom-out-down",duration:2500,delay:300})}><GreekKey/></span>
    <Lanterns className="eh-film-lanterns" delays={[400,900]}/>
    <Art name="xiangyun" className="eh-film-cloud eh-film-cloud-start" reveal="zoom-in" duration={2500} delay={400}/>
    <Art name="xiangyun" className="eh-film-cloud eh-film-cloud-end" reveal="zoom-in" duration={2500} delay={900}/>
    <h2 {...motionProps({reveal:"zoom-out",duration:1000})}>{t.video}</h2><CloudDivider reveal="fade-up" duration={1000} delay={800}/><p className="eh-lead" {...motionProps({reveal:"fade-up",duration:1000})}>{t.filmTitle}</p>
    <div className="eh-film-stage">
    <Art name="peony-left" className="eh-film-flower eh-film-flower-start" reveal="zoom-in" duration={2500} delay={1200} sway={3}/>
    <Art name="peony-right" className="eh-film-flower eh-film-flower-end" reveal="zoom-in" duration={2500} delay={1700} sway={5}/>
    <div className="eh-film-frame" {...motionProps({reveal:"zoom-in",duration:1000})}>
      {youtube||playing?<InvitationVideo ref={video} controls playsInline autoPlay={!youtube} preload="metadata" src={url} poster={cover||undefined} title={t.video} onPlay={()=>document.dispatchEvent(new CustomEvent("invitation-video-play"))} onError={()=>setFailed(true)}><a href={url}>{t.videoOpen}</a></InvitationVideo>
        :<button type="button" className="eh-film-poster" onClick={()=>setPlaying(true)} aria-label={t.filmPlay}>{cover?<img src={cover} alt="" loading="lazy" decoding="async"/>:<span className="eh-film-blank" aria-hidden="true"/>}<span className="eh-film-play" aria-hidden="true"><LineIcon kind="play"/></span><span className="eh-film-label">{t.filmPlay}</span></button>}
    </div>
    </div>
    {failed&&<p className="eh-feedback" role="alert">{t.filmError} <a className="eh-text-link" href={url} target="_blank" rel="noopener noreferrer">{t.videoOpen}</a></p>}
    {mode==="catalog"&&<p className="eh-note">{t.filmDemo}</p>}
  </div>;
}
