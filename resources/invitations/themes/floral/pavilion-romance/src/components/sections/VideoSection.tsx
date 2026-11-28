"use client";

import InvitationVideo from '../../../../../../_shared/components/InvitationVideo';
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import FloralTitle from "@/components/shared/FloralTitle";
import PhotoFrameBlooms from "@/components/shared/PhotoFrameBlooms";
import TopFrame from "@/components/shared/TopFrame";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import { useInvitationReducedMotion } from "../../../../../../_shared/lib/useInvitationReducedMotion";
import { invitationPhoto } from "@/lib/invitation-media";

export default function VideoSection({ src, poster, names }: { src: string; poster?: string; names: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const reducedMotion = useInvitationReducedMotion();
  const url = safeUrl(src, true);
  const posterUrl = poster ? safeUrl(/^([a-z][a-z\d+.-]*:|\/)/i.test(poster) ? poster : invitationPhoto(poster), true) : undefined;

  useEffect(() => {
    const node = video.current;
    if (!node) return;
    setFailed(false);
    const pause = () => { if (document.hidden) node.pause(); };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) node.pause();
    }, { threshold: 0.05 });
    observer?.observe(node);
    document.addEventListener("visibilitychange", pause);
    return () => { node.pause(); observer?.disconnect(); document.removeEventListener("visibilitychange", pause); };
  }, [url]);

  if (!url) return null;
  return <section id="video" className="snap-section flow-section reveal-scope pavilion-video-section" aria-labelledby="pavilion-video-heading">
    <TopFrame maxWidth={408} opacity={0.7} zIndex={1} />
    <header className="pavilion-section-heading">
      <FloralTitle serif><span id="pavilion-video-heading">Cerita dalam gerak</span></FloralTitle>
      <p>Ada cerita yang indah untuk diputar kembali.</p>
    </header>
    <motion.figure className="pavilion-video-figure" initial={reducedMotion ? false : { y: 24, scale: 0.97 }} whileInView={{ y: 0, scale: 1 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
      <div className="pavilion-video-mat">
        <PhotoFrameBlooms />
        <InvitationVideo key={url} ref={video} src={url} poster={posterUrl || undefined} controls playsInline preload="metadata" aria-label={`Video kenangan ${names}`} onLoadedMetadata={event => {
          const node = event.currentTarget;
          if (node.videoWidth && node.videoHeight) node.style.aspectRatio = `${node.videoWidth} / ${node.videoHeight}`;
        }} onPlay={() => document.dispatchEvent(new CustomEvent("invitation-video-play"))} onError={() => setFailed(true)}>
          <a href={url}>Buka video</a>
        </InvitationVideo>
      </div>
      <figcaption><p>{names}</p><span>Satu kisah, untuk selamanya.</span></figcaption>
      {failed && <div className="pavilion-video-error" role="alert"><p>Video belum dapat diputar.</p><button type="button" onClick={() => { setFailed(false); video.current?.load(); }}>Coba lagi</button><a href={url} target="_blank" rel="noopener noreferrer">Buka video</a></div>}
    </motion.figure>
  </section>;
}
