"use client";

import InvitationVideo from '../../../../../../_shared/components/InvitationVideo';
import { useEffect, useRef, useState } from "react";
import { KencanaHeading, KencanaMotion, kencanaPhoto } from "@/components/shared/KencanaComposition";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import { rhythmVars } from "@/lib/rhythm";
import { KencanaCorners, KencanaBand } from "@/components/shared/KencanaArt";

/** Native playback stops when the guest leaves this film; it never resumes automatically. */
export function installKencanaVideo(node: HTMLVideoElement): () => void {
  const pauseWhenHidden = () => { if (document.hidden) node.pause(); };
  const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) node.pause();
  }, { root: node.closest("[data-scroll-reader]"), threshold: 0 });
  observer?.observe(node);
  document.addEventListener("visibilitychange", pauseWhenHidden);
  pauseWhenHidden();
  return () => {
    node.pause();
    observer?.disconnect();
    document.removeEventListener("visibilitychange", pauseWhenHidden);
  };
}

export default function VideoSection({ src, poster, names }: { src?: string | null; poster?: string; names: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const url = safeUrl(src, true);
  const posterUrl = kencanaPhoto(poster);

  useEffect(() => {
    if (video.current && url) return installKencanaVideo(video.current);
  }, [url]);

  if (!url) return null;

  return <section id="video" className="snap-section flow-section ik-section ik-cinema" style={rhythmVars("video")} aria-labelledby="ik-video-heading">
    <div className="section-shell"><KencanaMotion>
      <KencanaHeading eyebrow="Kenangan yang hidup"><span id="ik-video-heading">Kisah dalam Gerak</span></KencanaHeading>
      <p className="ik-cinema-intro" data-kencana-reveal="copy">Ada momen yang ingin kita putar kembali.</p>
      <figure className="ik-cinema-figure">
        <div className="ik-cinema-frame" data-kencana-reveal="photo">
          <KencanaCorners />
          <InvitationVideo key={url} ref={video} src={url} poster={posterUrl || undefined} controls playsInline preload="metadata" aria-label={`Video kenangan ${names}`}
            onLoadedMetadata={event => {
              const node = event.currentTarget;
              if (node.videoWidth && node.videoHeight) node.style.setProperty("aspect-ratio", `${node.videoWidth} / ${node.videoHeight}`);
            }}
            onCanPlay={() => setFailedSource(null)}
            onPlay={() => document.dispatchEvent(new CustomEvent("invitation-video-play"))}
            onError={() => setFailedSource(url)}>
            <a href={url}>Buka video kenangan</a>
          </InvitationVideo>
        </div>
        <figcaption className="ik-cinema-caption" data-kencana-reveal="copy">
          <p className="ik-eyebrow">Sebuah film tentang kita</p>
          <p>{names}</p>
          <span>Satu kisah, untuk selamanya.</span>
          <KencanaBand />
        </figcaption>
        {failedSource === url && <div className="ik-cinema-error" role="alert">
          <p>Video belum dapat diputar. Periksa koneksi Anda, lalu coba kembali.</p>
          <button type="button" onClick={() => { setFailedSource(null); video.current?.load(); }}>Coba lagi</button>
        </div>}
      </figure>
    </KencanaMotion></div>
  </section>;
}
