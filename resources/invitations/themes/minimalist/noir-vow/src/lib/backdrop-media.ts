import type { InvitationConfig } from "./config-types";
import { asset } from "./assets";
import { invitationVideo } from "./invitation-media";
import { safeUrl } from "../../../../../_shared/lib/invitation-presentation.mjs";
import { youtubeVideoId } from "../../../../../_shared/lib/youtube-video.mjs";

export function backdropMedia(config: InvitationConfig, videoUrl?: string | null) {
  const src = (!youtubeVideoId(videoUrl) && safeUrl(videoUrl, true)) || safeUrl(config.coverVideo?.src, true)
    || safeUrl(config.coverVideo?.file ? invitationVideo(config.coverVideo.file) : "", true) || asset("couple-film.mp4");
  const photos = (config as InvitationConfig & { sectionPhotos?: Record<string, { src: string }[]> }).sectionPhotos;
  const poster = safeUrl(photos?.cover?.[0]?.src, true) || safeUrl(config.gallery[0]?.src, true) || safeUrl(config.couple.bride.photo, true);
  return { src, poster };
}

/** Playback belongs to the opening gate, visible pane and reader's motion preference. */
export function installBackdropPlayback(video: HTMLVideoElement, pane: HTMLElement, cover: HTMLElement | null = null): () => void {
  const root = document.documentElement;
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true, covered = cover !== null && typeof IntersectionObserver !== "undefined";
  let failed = false, disposed = false, playing = false;
  let generation = 0;
  const update = () => {
    const motion = root.dataset.noirMotion;
    const reduced = motion === "reduced" || (motion !== "full" && preference.matches);
    const active = root.dataset.rimbaDecorations !== "off" && !disposed && !failed && visible && !covered && !document.hidden && root.dataset.rimbaOpening !== "closed" && root.dataset.noirFilmPaused !== "true" && !reduced;
    if (playing === active) { return; }
    playing = active;
    const attempt = ++generation;
    if (!active) { video.pause(); video.hidden = true; return; }
    video.hidden = false;
    video.play()?.catch(() => {
      if (!disposed && attempt === generation) { fail(); }
    });
  };
  const fail = () => {
    failed = true;
    pane.dataset.noirFilmUnavailable = "true";
    update();
    video.hidden = true;
  };
  delete pane.dataset.noirFilmUnavailable;
  video.hidden = true;
  const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === cover) { covered = entry.isIntersecting; }
      else { visible = entry.isIntersecting; }
    }
    update();
  });
  observer?.observe(pane);
  if (cover) { observer?.observe(cover); }
  const mutations = typeof MutationObserver === "undefined" ? null : new MutationObserver(update);
  mutations?.observe(root, { attributes: true, attributeFilter: ["data-rimba-opening", "data-noir-motion", "data-noir-film-paused", "data-rimba-decorations"] });
  document.addEventListener("visibilitychange", update);
  preference.addEventListener("change", update);
  video.addEventListener("error", fail);
  update();
  return () => {
    disposed = true; generation++; video.pause(); video.hidden = true;
    observer?.disconnect(); mutations?.disconnect();
    document.removeEventListener("visibilitychange", update);
    preference.removeEventListener("change", update);
    video.removeEventListener("error", fail);
  };
}
