"use client";

import { useRef, useState, type KeyboardEvent, type SyntheticEvent } from "react";
import PhotoLightbox, { type GalleryTrackProps } from "./PhotoLightbox";

type Props = { photos: GalleryTrackProps["photos"]; locale?: "id" | "en"; prefix?: string };

function showUnavailablePhoto(event: SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.hidden = true;
  event.currentTarget.previousElementSibling?.removeAttribute("hidden");
}

/** The same featured photograph and four-column contact sheet for minimalist masters. */
export function MinimalistGallerySurface({ photos, openPhoto, locale = "id" }: GalleryTrackProps & { locale?: "id" | "en" }) {
  const [selection, setSelection] = useState<{ src: string; index: number } | null>(null);
  const thumbnails = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const current = selection && photos[selection.index]?.src === selection.src ? selection.index : Math.max(0, photos.findIndex(photo => photo.src === selection?.src));
  const photo = photos[current];
  const en = locale === "en";
  if (!photo) { return null; }

  function select(index: number, focus = false) {
    const next = (index + photos.length) % photos.length;
    setSelection({ src: photos[next].src, index: next });
    const button = thumbnails.current?.children[next] as HTMLButtonElement | undefined;
    if (focus) { button?.focus({ preventScroll: true }); }
    button?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number, focus = false) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = index - 1; break;
      case "ArrowRight": next = index + 1; break;
      case "Home": next = 0; break;
      case "End": next = photos.length - 1; break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
    select(next, focus);
  }

  return <figure className="minimalist-gallery" data-minimalist-gallery>
    <button type="button" className="minimalist-gallery-feature" data-minimalist-feature
      aria-label={`${en ? "Enlarge photo" : "Perbesar foto"} ${current + 1}: ${photo.alt || (en ? "Our memories" : "Kenangan kami")}`}
      onKeyDown={event => navigate(event, current)}
      onPointerDown={event => { swiped.current = false; if (event.pointerType !== "mouse" && event.isPrimary) { gesture.current = { x: event.clientX, y: event.clientY }; } }}
      onPointerCancel={() => { gesture.current = null; }}
      onPointerUp={event => {
        const start = gesture.current;
        gesture.current = null;
        if (!start) { return; }
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped.current = true; select(current + (dx < 0 ? 1 : -1)); }
      }}
      onClick={event => { if (swiped.current && event.detail !== 0) { swiped.current = false; return; } swiped.current = false; openPhoto(current, event.currentTarget); }}>
      <span key={`${photo.src}-fallback`} className="minimalist-gallery-fallback" aria-hidden="true" hidden>{en ? "Photo unavailable" : "Foto belum dapat dimuat"}</span>
      <img key={photo.src} src={photo.src} alt={photo.alt || `${en ? "Photo" : "Foto"} ${current + 1}`} loading="lazy" decoding="async" draggable={false} onError={showUnavailablePhoto} />
    </button>
    <div className="minimalist-gallery-thumbnails" data-minimalist-thumbnails ref={thumbnails} role="group" aria-label={en ? "Choose a photo" : "Pilih foto"}>
      {photos.map((item, index) => <button type="button" key={`${item.src}-${index}`} data-minimalist-thumb={index} aria-pressed={index === current}
        aria-label={`${en ? "Show photo" : "Tampilkan foto"} ${index + 1}${item.alt ? `: ${item.alt}` : ""}`}
        onClick={() => select(index)} onKeyDown={event => navigate(event, index, true)}>
        <span className="minimalist-gallery-fallback" aria-hidden="true" hidden>{String(index + 1).padStart(2, "0")}</span>
        <img src={item.src} alt="" loading="lazy" decoding="async" draggable={false} onError={showUnavailablePhoto} />
      </button>)}
    </div>
    <figcaption><span role="status" aria-live="polite" aria-atomic="true">{String(current + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}</span></figcaption>
  </figure>;
}

export default function MinimalistGallery({ photos, locale = "id", prefix = "minimalist" }: Props) {
  return <PhotoLightbox photos={photos} locale={locale} prefix={prefix} renderGallery={surface => <MinimalistGallerySurface {...surface} locale={locale} />} />;
}
