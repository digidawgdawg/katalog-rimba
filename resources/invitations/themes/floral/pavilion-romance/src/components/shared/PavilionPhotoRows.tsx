"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { Pause, Play } from "lucide-react";
import type { GalleryTrackProps } from "../../../../../../_shared/components/PhotoLightbox";
import { useDecorativeReducedMotion } from "../../../../../../_shared/lib/useInvitationReducedMotion";
import PhotoFrameBlooms from "@/components/shared/PhotoFrameBlooms";
import { hideBrokenImage } from "@/lib/image-fallback";

export default function PavilionPhotoRows({ photos, openPhoto, isOpen }: GalleryTrackProps) {
  const root = useRef<HTMLDivElement>(null);
  const viewports = useRef<(HTMLDivElement | null)[]>([]);
  const directions = useRef([1, 1]), elapsed = useRef(0);
  const inView = useInView(root, { amount: 0.1 });
  const reducedMotion = useDecorativeReducedMotion();
  const [paused, setPaused] = useState(false), [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false), [background, setBackground] = useState(false);
  const running = inView && !paused && !hovered && !focused && !background && !isOpen && !reducedMotion;
  const split = Math.ceil(photos.length / 2);
  const rows = [photos.slice(0, split), photos.slice(split)];

  useEffect(() => {
    const update = () => setBackground(document.hidden);
    document.addEventListener("visibilitychange", update);
    update();
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    if (!running) return;
    const nodes = viewports.current.filter((node): node is HTMLDivElement => node !== null);
    let frame = 0, previous: number | null = null;
    const positions = nodes.map(node => node.scrollLeft);
    const tick = (time: number) => {
      const delta = previous === null ? 0 : Math.min(50, time - previous);
      previous = time; elapsed.current += delta;
      nodes.forEach((node, row) => {
        const limit = Math.max(0, node.scrollWidth - node.clientWidth);
        if (limit === 0 || elapsed.current < row * 950) return;
        const edge = Math.max(0, Math.min(positions[row], limit - positions[row]));
        const speed = 22 * (0.4 + 0.6 * Math.min(1, edge / 36));
        positions[row] = Math.max(0, Math.min(limit, positions[row] + directions.current[row] * speed * delta / 1000));
        if (positions[row] >= limit) directions.current[row] = -1;
        if (positions[row] <= 0) directions.current[row] = 1;
        node.scrollLeft = positions[row];
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, photos.length]);

  return <div ref={root} className="pavilion-gallery" data-running={running}>
    <div className="pavilion-gallery-rows"
      onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)} onPointerDown={() => setPaused(true)} onWheel={() => setPaused(true)}
      onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      {rows.map((row, rowIndex) => row.length > 0 && <div key={rowIndex} ref={node => { viewports.current[rowIndex] = node; }} className="pavilion-gallery-viewport" role="region" tabIndex={0} aria-label={`Baris foto ${rowIndex + 1}`} onKeyDown={event => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault(); setPaused(true);
          event.currentTarget.scrollBy({ left: event.key === "ArrowRight" ? 160 : -160, behavior: reducedMotion ? "instant" : "smooth" });
        }
      }}>
        <div className="pavilion-gallery-ribbon" data-gallery-row={rowIndex + 1} data-single={row.length === 1}>
          {row.map((photo, index) => {
            const photoIndex = rowIndex === 0 ? index : split + index;
            const wide = rowIndex === 0 ? index % 4 === 0 || index % 4 === 3 : index % 4 === 1 || index % 4 === 2;
            return <button key={`${photo.src}-${photoIndex}`} type="button" className="pavilion-gallery-photo" data-wide={wide} data-photo={photoIndex} aria-label={`Perbesar foto ${photoIndex + 1}: ${photo.alt || "Kenangan kami"}`} onClick={event => openPhoto(photoIndex, event.currentTarget)}>
              <span className="pavilion-photo-window"><img src={photo.src} alt={photo.alt || `Kenangan ${photoIndex + 1}`} loading="lazy" decoding="async" draggable={false} onError={hideBrokenImage} /></span>
              <PhotoFrameBlooms />
            </button>;
          })}
        </div>
      </div>)}
    </div>
    {!reducedMotion && photos.length > 2 && <div className="pavilion-gallery-footer">
      <button type="button" className="pavilion-motion-toggle" aria-pressed={paused} onClick={() => setPaused(value => !value)}>
        {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
        {paused ? "Putar gerak" : "Jeda gerak"}
      </button>
    </div>}
  </div>;
}
