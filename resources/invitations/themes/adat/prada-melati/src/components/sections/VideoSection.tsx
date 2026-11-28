"use client";

import InvitationVideo from '../../../../../../_shared/components/InvitationVideo';
import { useEffect, useRef, useState } from "react";
import { PradaHeading, PradaPanel } from "@/components/shared/PradaComposition";
import { useScrollContainer } from "@/components/shared/scroll-context";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";

export default function VideoSection({ src, poster, names }: { src: string; poster?: string; names: string }) {
  const url = safeUrl(src, true);
  const video = useRef<HTMLVideoElement>(null);
  const reader = useScrollContainer();
  const [failedSource, setFailedSource] = useState<string | null>(null);
  useEffect(() => {
    const node = video.current;
    if (!node) return;
    const hide = () => { if (document.hidden) node.pause(); };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) node.pause();
    }, { root: reader?.current ?? null, threshold: 0.05 });
    observer?.observe(node);
    document.addEventListener("visibilitychange", hide);
    return () => { node.pause(); document.dispatchEvent(new CustomEvent("invitation-video-stop")); observer?.disconnect(); document.removeEventListener("visibilitychange", hide); };
  }, [url, reader]);
  if (!url) return null;
  return <PradaPanel id="video">
    <PradaHeading eyebrow="Cerita dalam gerak" title="Film Kami" />
    <p className="pm-intro" data-prada-reveal="copy">Ada bahagia yang ingin kami putar kembali, dan kenang sepanjang waktu.</p>
    <figure className="pm-film">
      <div className="pm-film-mount">
        <span className="pm-film-label" data-prada-reveal="copy">Film pernikahan</span>
        <InvitationVideo key={url} ref={video} className="pm-film-player" src={url} poster={safeUrl(poster, true) || undefined} controls playsInline preload="metadata"
          aria-label={`Film pernikahan ${names}`} onError={() => { setFailedSource(url); document.dispatchEvent(new CustomEvent("invitation-video-stop")); }}
          onPlay={() => document.dispatchEvent(new CustomEvent("invitation-video-play"))}
          onPause={() => document.dispatchEvent(new CustomEvent("invitation-video-stop"))}
          onEnded={() => document.dispatchEvent(new CustomEvent("invitation-video-stop"))}
          onLoadedMetadata={event => {
            const node = event.currentTarget;
            if (node.videoWidth && node.videoHeight) node.style.aspectRatio = `${node.videoWidth} / ${node.videoHeight}`;
          }}><a href={url}>Buka video</a></InvitationVideo>
        <span className="pm-film-ornament" aria-hidden="true" />
      </div>
      <figcaption data-prada-reveal="copy"><p>{names}</p><span>Satu kisah, untuk selamanya.</span></figcaption>
      {failedSource === url && <div className="pm-video-error" role="alert">
        <p>Video belum dapat diputar.</p>
        <button type="button" onClick={() => { setFailedSource(null); video.current?.load(); }}>Coba lagi</button>
        <a href={url} target="_blank" rel="noopener noreferrer">Buka video</a>
      </div>}
    </figure>
  </PradaPanel>;
}
