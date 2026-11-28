"use client";
import { useDecorationsAllowed } from "../../../../../../_shared/lib/useDecorationsAllowed";

import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import type { GalleryTrackProps } from "../../../../../../_shared/components/PhotoLightbox";
import { useInvitationAnimations } from "./MotionProvider";
import { attachFilmstripMotion } from "@/lib/filmstrip-motion";

const LOCAL = process.env.NEXT_PUBLIC_RENDERER_BASE ?? "";

export default function PhotoFilmstrip({ photos, isOpen, openPhoto }: GalleryTrackProps) {
  const ref = useRef<HTMLDivElement>(null);
  const controller = useRef<ReturnType<typeof attachFilmstripMotion> | null>(null);
  const decorations = useDecorationsAllowed();
  const animated = useInvitationAnimations() && decorations;
  const expanded = useRef(isOpen);
  expanded.current = isOpen;
  const signature = photos.map(photo => photo.src).join("\n");
  useLayoutEffect(() => {
    if (!ref.current) { return; }
    controller.current = attachFilmstripMotion(ref.current, animated);
    controller.current.setModalOpen(expanded.current);
    return () => { controller.current?.destroy(); controller.current = null; };
  }, [animated, signature]);
  useEffect(() => { controller.current?.setModalOpen(isOpen); }, [isOpen]);
  const split = Math.ceil(photos.length / 2);
  const rows = [photos.slice(0, split), photos.slice(split)];

  function open(index: number, button: HTMLButtonElement) {
    const viewport = button.closest<HTMLElement>("[data-filmstrip-row]");
    const canonical = viewport?.querySelector<HTMLButtonElement>(`[data-photo="${index}"]`) ?? button;
    if (viewport) { viewport.scrollLeft = Math.max(0, canonical.offsetLeft - (viewport.clientWidth - canonical.offsetWidth) / 2); }
    openPhoto(index, canonical);
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") { return; }
    event.preventDefault();
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-photo]"));
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    const next = buttons[Math.max(0, Math.min(buttons.length - 1, index + (event.key === "ArrowRight" ? 1 : -1)))];
    next?.focus({ preventScroll: true });
    if (next) { event.currentTarget.scrollLeft = Math.max(0, next.offsetLeft - 24); }
  }

  return <div ref={ref} className="warm-filmstrip" data-filmstrip data-slide-interactive>
    <div className="warm-filmstrip-rows">
      {rows.map((row, rowIndex) => row.length > 0 && <div key={rowIndex} className="warm-filmstrip-row" data-filmstrip-row={rowIndex} role="region" tabIndex={0} aria-label={`Baris foto ${rowIndex + 1}. Geser atau gunakan tombol panah.`} onKeyDown={navigate}>
        <div className="warm-filmstrip-track" data-filmstrip-track>
          {[0, 1, 2].map(copy => (copy === 0 || row.length > 1) && <div key={copy} className="warm-filmstrip-group" data-filmstrip-group={copy === 0 ? "" : undefined} data-filmstrip-copy={copy > 0 ? "" : undefined} hidden={copy > 0} aria-hidden={copy > 0 ? true : undefined}>
            {row.map((photo, position) => {
              const index = position + (rowIndex === 0 ? 0 : split);
              const wide = rowIndex === 0 ? position % 4 === 0 || position % 4 === 3 : position % 4 === 1 || position % 4 === 2;
              return <button key={`${index}-${photo.src}`} type="button" className={`warm-filmstrip-photo ${wide ? "is-wide" : "is-narrow"}`} data-photo={copy === 0 ? index : undefined} data-photo-copy={copy > 0 ? index : undefined} tabIndex={copy > 0 ? -1 : undefined} aria-label={`Perbesar foto ${index + 1}`} onClick={event => open(index, event.currentTarget)}>
                <img className="warm-filmstrip-image" src={photo.src} alt={photo.alt || `Foto ${index + 1}`} draggable={false} loading="lazy" decoding="async" />
                <img className="warm-filmstrip-flower flower-bottom" src={`${LOCAL}/images/refresh/warm-sakura-v2.webp`} alt="" aria-hidden="true" draggable={false} loading="lazy" decoding="async" />
              </button>;
            })}
          </div>)}
        </div>
      </div>)}
    </div>
  </div>;
}
