"use client";
import { useEffect, useRef } from "react";
import { asset } from "@/lib/assets";
import { invitationVideo } from "@/lib/invitation-media";
import { installBackdropPlayback } from "@/lib/backdrop-media";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import type { InvitationConfig } from "@/lib/config-types";

export default function VideoBackdrop({ video, poster, framed = false, pauseDuringCover = false }: {
  video?: InvitationConfig["coverVideo"]; poster?: string; framed?: boolean; pauseDuringCover?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const src = safeUrl(video?.src, true) || safeUrl(video?.file ? invitationVideo(video.file) : "", true) || asset("couple-film.mp4");
  const still = safeUrl(poster, true) || undefined;
  useEffect(() => {
    const cover = pauseDuringCover ? document.getElementById("cover") : null;
    if (videoRef.current && paneRef.current) { return installBackdropPlayback(videoRef.current, paneRef.current, cover); }
  }, [src, pauseDuringCover]);
  return <>
    {!framed && still && <div className="noir-backdrop-anchor noir-backdrop-still" aria-hidden="true" data-motion-authored>
      <div className="noir-backdrop">
        <img key={still} className="noir-backdrop-poster" src={still} alt="" decoding="async" onError={event => { event.currentTarget.hidden = true; }} />
        <div className="noir-backdrop-shade" />
      </div>
    </div>}
    <div className={framed ? "noir-cover-film" : "noir-backdrop-anchor"} aria-hidden="true" data-motion-authored>
      <div className="noir-backdrop" ref={paneRef}>
        {/* Cover: foto yang sama dengan sampul depan berjaga di belakang video —
            terlihat sampai video mulai berjalan, dan tetap tampil bila video
            gagal, dijeda, atau pembaca memilih gerak minimal. */}
        {framed && still && <img key={still} className="noir-backdrop-poster" src={still} alt="" decoding="async" onError={event => { event.currentTarget.hidden = true; }} />}
        <video key={src} ref={videoRef} src={src} muted loop playsInline preload={framed ? "auto" : "none"} hidden />
        {framed ? <div className="noir-cover-shade" /> : <div className="noir-backdrop-shade" />}
      </div>
    </div>
  </>;
}
