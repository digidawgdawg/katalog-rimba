import InvitationVideo from '../../../../../../_shared/components/InvitationVideo';
import { useEffect, useRef } from "react";
import type { Locale } from "../../lib/config-types";
import { copy, safeUrl } from "../../lib/presentation.mjs";
import { SectionHeading } from "../Stationery";

export default function VideoSection({ src, locale }: { src?: string | null; locale: Locale }) {
  const t = copy[locale];
  const url = safeUrl(src, true);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current;
    const panel = element?.closest(".master-slide");
    if (!element || !panel) return;
    const observer = new MutationObserver(() => { if (panel.hasAttribute("hidden")) element.pause(); });
    observer.observe(panel, { attributes: true, attributeFilter: ["hidden"] });
    return () => { observer.disconnect(); element.pause(); };
  }, [url]);
  return <div className="editorial-content video-content"><SectionHeading label={t.video} title={locale === "en" ? "A moment in motion." : "Cerita dalam gerak."}/>{url ? <><InvitationVideo ref={video} controls playsInline preload="none" src={url} onPlay={() => document.dispatchEvent(new CustomEvent("invitation-video-play"))}><a href={url}>{t.videoFallback}</a></InvitationVideo><a className="editorial-text-link" href={url} target="_blank" rel="noopener noreferrer">{t.videoFallback} ↗</a></> : <p>{t.videoMissing}</p>}</div>;
}
