"use client";

import { useEffect, useRef, type VideoHTMLAttributes } from "react";
import InvitationVideo from "../../../../../../_shared/components/InvitationVideo";

/** Native films share the music handoff and stop when the guest leaves the section. */
export default function WarmFilmPlayer(props: VideoHTMLAttributes<HTMLVideoElement>) {
  const media = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = media.current;
    if (!video) return;
    const pause = () => { if (!video.paused) video.pause(); };
    const visibility = () => { if (document.hidden) pause(); };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) pause();
    }, { root: video.closest(".snap-container"), threshold: .02 });
    observer?.observe(video);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      pause();
      document.dispatchEvent(new CustomEvent("invitation-video-stop"));
      observer?.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [props.src]);
  return <InvitationVideo {...props} ref={media} onPlay={event => {
    document.dispatchEvent(new CustomEvent("invitation-video-play"));
    props.onPlay?.(event);
  }} onPause={event => {
    document.dispatchEvent(new CustomEvent("invitation-video-stop"));
    props.onPause?.(event);
  }} onEnded={event => {
    document.dispatchEvent(new CustomEvent("invitation-video-stop"));
    props.onEnded?.(event);
  }} onError={event => {
    document.dispatchEvent(new CustomEvent("invitation-video-stop"));
    props.onError?.(event);
  }} />;
}
