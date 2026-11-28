import type { InvitationConfig, Locale } from "../lib/config-types";
import {getCopy} from "../lib/i18n";
import {safeUrl} from "../lib/presentation.mjs";
import {useAudio,PlayIcon} from "../../../../../_shared/components/InvitationAudio";
export {default,useAudio,PlayIcon} from "../../../../../_shared/components/InvitationAudio";
const clock=(time:number)=>`${Math.floor(time/60)}:${String(Math.floor(time%60)).padStart(2,"0")}`;

export function AudioCard({music,locale}:{music:InvitationConfig["music"];locale:Locale}) {
  const control=useAudio(),t=getCopy(locale),available=control?.available??false;
  if(!safeUrl(music.src||music.file,true))return null;
  return <div className="ov-audio-card"><strong>{music.title||t.music}</strong>{music.artist&&<span>{music.artist}</span>}<label className="ov-seek"><span className="ov-visually-hidden">{locale==="id"?"Posisi lagu":"Track position"}</span><input type="range" min={0} max={control?.duration||1} value={control?.time??0} step="0.1" disabled={!available||!control?.duration} onChange={event=>control?.seek(Number(event.target.value))}/></label><div className="ov-audio-times"><span>{clock(control?.time??0)}</span><span>{control?.duration?clock(control.duration):"--:--"}</span></div><div className="ov-audio-buttons"><button type="button" disabled={!available} onClick={()=>control?.mute()} aria-pressed={control?.muted??false} aria-label={locale==="id"?"Bisukan musik":"Mute music"}><svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3z"/>{control?.muted?<path d="m16 8 6 8m0-8-6 8"/>:<path d="M16 7q7 5 0 10"/>}</svg></button><button type="button" className="ov-audio-play" disabled={!available} onClick={()=>control?.toggle()} aria-label={control?.playing?t.musicPause:t.musicPlay}><PlayIcon playing={control?.playing??false}/></button><button type="button" disabled={!available||!control?.duration} onClick={()=>control?.seek(0)} aria-label={locale==="id"?"Putar dari awal":"Restart track"}><svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" aria-hidden="true"><path d="M4 4v6h6M4 10a8 8 0 1 1 0 6"/></svg></button></div>{control?.failed&&<p role="status">{t.musicError}</p>}</div>;
}
