import type { Locale } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { PlayIcon, useAudio } from "./AudioProvider";

/** Floating 44px control; hidden entirely when the invitation has no music. */
export default function MusicPlayer({locale,title}:{locale:Locale;title?:string}) {
  const control=useAudio(),t=getCopy(locale);
  if(!control?.available)return null;
  return <div className="eh-music"><button type="button" aria-pressed={control.playing} aria-label={[control.playing?t.musicPause:t.musicPlay,title].filter(Boolean).join(" · ")} onClick={()=>control.toggle()}><PlayIcon playing={control.playing}/></button>{control.failed&&<small role="status">{t.musicError}</small>}</div>;
}
