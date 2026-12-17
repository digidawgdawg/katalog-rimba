import { useEffect, useRef } from "react";
import { safeUrl } from "../lib/presentation.mjs";

export default function CinematicBackdrop({ src, poster, paused = false }: { src?: string | null; poster?: string; paused?: boolean }) {
  const video = useRef<HTMLVideoElement>(null), foregroundFilm = useRef(false);
  const url = safeUrl(src, true), image = safeUrl(poster, true);
  useEffect(() => {
    const node = video.current;
    if (!node || !url) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const root = document.documentElement;
    const sync = () => {
      if (paused || media.matches || saveData || document.hidden || foregroundFilm.current || root?.dataset.rimbaOpening === "closed" || root?.dataset.rimbaDecorations === "off") node.pause();
      else node.play().catch(() => {});
    };
    const stop = () => { foregroundFilm.current = true; sync(); };
    const resume = () => { foregroundFilm.current = false; sync(); };
    sync();
    const opening = typeof MutationObserver === "undefined" ? null : new MutationObserver(sync);
    if (root) opening?.observe(root, { attributes: true, attributeFilter: ["data-rimba-opening", "data-rimba-decorations"] });
    media.addEventListener("change", sync);
    document.addEventListener("invitation-open", sync);
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("invitation-video-play", stop);
    document.addEventListener("invitation-video-stop", resume);
    return () => {
      node.pause(); opening?.disconnect(); media.removeEventListener("change", sync);
      document.removeEventListener("invitation-open", sync);
      document.removeEventListener("visibilitychange", sync);
      document.removeEventListener("invitation-video-play", stop);
      document.removeEventListener("invitation-video-stop", resume);
    };
  }, [url, paused]);
  return <div className="mb-cinematic-backdrop" data-cinematic-backdrop data-motion-authored aria-hidden="true">
    {url && <video key={url} ref={video} src={url} poster={image || undefined} muted loop playsInline preload="none" tabIndex={-1} onError={event => { event.currentTarget.hidden = true; }} />}
    {image && <img key={image} src={image} alt="" decoding="async" fetchPriority="high" onError={event => { event.currentTarget.hidden = true; }} />}
    <div className="mb-cinematic-scrim" />
  </div>;
}
