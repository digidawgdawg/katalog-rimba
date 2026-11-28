"use client";
import { useEffect, useRef } from "react";
import { asset } from "@/lib/assets";
import { invitationVideo } from "@/lib/invitation-media";
import { installBackdropPlayback } from "@/lib/backdrop-media";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import type { InvitationConfig } from "@/lib/config-types";

export default function VideoBackdrop({ video, poster, file = "couple-film.mp4" }: {
  video?: InvitationConfig["coverVideo"]; poster?: string; file?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const src = safeUrl(video?.src, true) || safeUrl(video?.file ? invitationVideo(video.file) : "", true) || asset(file);
  const still = safeUrl(poster, true) || undefined;
  useEffect(() => {
    if (videoRef.current && paneRef.current) { return installBackdropPlayback(videoRef.current, paneRef.current); }
  }, [src]);
  return <div className="noir-backdrop-anchor" aria-hidden="true">
    <div className="noir-backdrop" ref={paneRef}>
      {still && <img key={still} className="noir-backdrop-poster" src={still} alt="" decoding="async" onError={event => { event.currentTarget.hidden = true; }} />}
      <video key={src} ref={videoRef} src={src} poster={still} muted loop playsInline preload="none" hidden />
      <div className="noir-backdrop-shade" />
    </div>
  </div>;
}
