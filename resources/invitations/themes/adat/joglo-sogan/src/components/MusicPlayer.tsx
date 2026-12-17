import type { Locale } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { PlayIcon, useAudio } from "./AudioProvider";

export default function MusicPlayer({locale,title}:{locale:Locale;title?:string}) {
  const control=useAudio(),t=getCopy(locale);
  return <div className="jg-music"><button type="button" data-playing={control?.playing?"true":"false"} disabled={!control?.available} aria-label={[control?.playing?t.musicPause:t.musicPlay,title].filter(Boolean).join(" - ")} onClick={()=>control?.toggle()}><PlayIcon playing={control?.playing??false}/></button>{control?.failed&&<small role="status">{t.musicError}</small>}</div>;
}
