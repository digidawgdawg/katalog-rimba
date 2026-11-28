"use client";

import InvitationVideo from '../../../../../../_shared/components/InvitationVideo';
import { useEffect, useRef, useState } from "react";
import TopFrame from "@/components/shared/TopFrame";
import FloralTitle from "@/components/shared/FloralTitle";
import FloralDivider from "@/components/shared/FloralDivider";
import { asset } from "@/lib/assets";
import { hideBrokenImage } from "@/lib/image-fallback";
import { invitationPhoto } from "@/lib/invitation-media";
import { rhythmVars } from "@/lib/rhythm";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";

export default function VideoSection({ src, poster, names }: { src: string; poster?: string; names: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const url = safeUrl(src, true);
  const posterUrl = poster ? safeUrl(/^([a-z][a-z\d+.-]*:|\/)/i.test(poster) ? poster : invitationPhoto(poster), true) : "";

  useEffect(() => {
    const node = video.current;
    if (!node) return;
    setFailed(false);
    const hide = () => { if (document.hidden) node.pause(); };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) node.pause();
    }, { threshold: 0.05 });
    observer?.observe(node);
    document.addEventListener("visibilitychange", hide);
    return () => { node.pause(); observer?.disconnect(); document.removeEventListener("visibilitychange", hide); };
  }, [url]);

  if (!url) return null;
  return <section id="video" className="snap-section flow-section mood-sky reveal-scope sb-video-section" style={rhythmVars("video")} aria-labelledby="sb-video-heading">
    <div className="soft-wash" aria-hidden="true" />
    <TopFrame opacity={0.72} zIndex={1} />
    <div className="section-shell">
      <p className="type-eyebrow">Film pernikahan</p>
      <FloralTitle serif size="clamp(30px, 8vw, 40px)"><span id="sb-video-heading">Cerita dalam Gerak</span></FloralTitle>
      <p className="sb-section-intro">Momen yang ingin kami kenang, sekali lagi.</p>
      <FloralDivider maxWidth={210} />
      <figure className="sb-video-figure" data-scene-part="film">
        <div className="sb-video-mat">
          <img className="sb-video-flower sb-video-flower-top" src={asset("SudutBunga2.webp")} alt="" aria-hidden="true" loading="lazy" onError={hideBrokenImage} />
          <img className="sb-video-flower sb-video-flower-bottom" src={asset("SudutBunga.webp")} alt="" aria-hidden="true" loading="lazy" onError={hideBrokenImage} />
          <InvitationVideo key={url} ref={video} src={url} poster={posterUrl || undefined} controls playsInline preload="metadata" aria-label={`Film pernikahan ${names}`} onError={() => setFailed(true)} onPlay={() => document.dispatchEvent(new CustomEvent("invitation-video-play"))} onLoadedMetadata={event => {
            const node = event.currentTarget;
            if (node.videoWidth && node.videoHeight) node.style.aspectRatio = `${node.videoWidth} / ${node.videoHeight}`;
          }}><a href={url}>Buka video</a></InvitationVideo>
        </div>
        <figcaption><p>{names}</p><span className="type-body-sm">Satu cerita. Seumur hidup bersama.</span></figcaption>
        {failed && <div className="sb-video-error" role="alert"><p>Video belum dapat diputar.</p><button type="button" onClick={() => { setFailed(false); video.current?.load(); }}>Coba lagi</button><a href={url} target="_blank" rel="noopener noreferrer">Buka video</a></div>}
      </figure>
    </div>
  </section>;
}
