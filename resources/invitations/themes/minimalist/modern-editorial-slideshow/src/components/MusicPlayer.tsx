import { useEffect, useRef, useState } from "react";
import type { Locale } from "../lib/config-types";
import { copy, safeUrl } from "../lib/presentation.mjs";

/** Audio remains mounted while slides change. No default recording is bundled. */
export default function MusicPlayer({ src, locale }: { src: string; locale: Locale }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const t = copy[locale];
  const url = safeUrl(src, true);
  useEffect(() => {
    const element = audio.current;
    if (!element || !url) return;
    setPlaying(false); setFailed(false);
    function play() { element!.play().then(() => setFailed(false)).catch(() => { setPlaying(false); setFailed(true); }); }
    const pauseForVideo = () => element.pause();
    document.addEventListener("invitation-open", play, { once: true });
    document.addEventListener("invitation-video-play", pauseForVideo);
    return () => { document.removeEventListener("invitation-open", play); document.removeEventListener("invitation-video-play", pauseForVideo); element.pause(); };
  }, [url]);
  if (!url) return null;
  function toggle() {
    const element = audio.current;
    if (!element) return;
    if (!element.paused) element.pause();
    else element.play().then(() => setFailed(false)).catch(() => { setPlaying(false); setFailed(true); });
  }
  return <div className="editorial-audio"><audio ref={audio} src={url} loop preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => { setPlaying(false); setFailed(true); }}/><button type="button" aria-label={playing ? t.musicPause : t.musicPlay} aria-pressed={playing} onClick={toggle}>{playing ? "Ⅱ" : "♫"}</button>{failed && <small role="status">{t.musicFailed}</small>}</div>;
}
