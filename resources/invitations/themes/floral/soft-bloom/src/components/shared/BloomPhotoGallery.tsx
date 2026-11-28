"use client";

import { useEffect, useRef, useState } from "react";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import { useDecorativeReducedMotion } from "../../../../../../_shared/lib/useInvitationReducedMotion";
import { asset } from "@/lib/assets";
import { hideBrokenImage } from "@/lib/image-fallback";
import { advanceGalleryRow, galleryRows, GALLERY_MOTION_DURATION } from "@/lib/gallery-motion";
import type { InvitationConfig } from "@/lib/config-types";

type Photo = InvitationConfig["gallery"][number];

function PhotoRows({ photos, open, expanded }: { photos: Photo[]; open: (index: number, button: HTMLButtonElement) => void; expanded: boolean }) {
  const rows = galleryRows(photos.length);
  const root = useRef<HTMLDivElement>(null), tracks = useRef<(HTMLDivElement | null)[]>([]);
  const directions = useRef([1, 1]), activeTime = useRef(0);
  const drag = useRef<{ node: HTMLDivElement; x: number; y: number; left: number; pointer: number } | null>(null);
  const dragged = useRef(false);
  const [visible, setVisible] = useState(false), [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [hovered, setHovered] = useState(false), [focused, setFocused] = useState(false), [background, setBackground] = useState(false);
  const reduce = useDecorativeReducedMotion();
  function releaseDrag() {
    const active = drag.current;
    if (active?.node.hasPointerCapture(active.pointer)) active.node.releasePointerCapture(active.pointer);
    drag.current = null;
  }

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => setVisible(entries.some(entry => entry.isIntersecting)), { threshold: .08 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setBackground(document.hidden);
    update(); document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    if (!visible || paused || finished || hovered || focused || background || expanded || reduce) return;
    const nodes = tracks.current.filter((node): node is HTMLDivElement => node !== null);
    const limits = nodes.map(() => 0);
    const positions = nodes.map(node => node.scrollLeft);
    let frame = 0, previous: number | null = null;
    const tick = (time: number) => {
      const delta = previous === null ? 0 : Math.min(50, time - previous);
      previous = time; activeTime.current += delta;
      const nextPositions = nodes.map((_, index) => advanceGalleryRow(positions[index], directions.current[index], limits[index], delta, activeTime.current, index));
      nextPositions.forEach((next, index) => { positions[index] = next.position; directions.current[index] = next.direction; nodes[index].scrollLeft = next.position; });
      if (activeTime.current >= GALLERY_MOTION_DURATION) { frame = 0; setFinished(true); return; }
      frame = requestAnimationFrame(tick);
    };
    const measure = () => {
      nodes.forEach((node, index) => { limits[index] = Math.max(0, node.scrollWidth - node.clientWidth); positions[index] = Math.min(positions[index], limits[index]); });
      if (limits.some(limit => limit > 0)) { if (!frame) frame = requestAnimationFrame(tick); }
      else { cancelAnimationFrame(frame); frame = 0; previous = null; }
    };
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    nodes.forEach(node => resize?.observe(node));
    window.addEventListener("resize", measure); measure();
    return () => { cancelAnimationFrame(frame); resize?.disconnect(); window.removeEventListener("resize", measure); };
  }, [visible, paused, finished, hovered, focused, background, expanded, reduce, photos.length]);

  return <div ref={root} className="sb-photo-gallery" data-bloom-gallery data-bloom-paused={paused || finished || expanded || reduce}>
    <div className="sb-photo-stage" onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }} onPointerLeave={() => setHovered(false)} onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      {rows.map((indexes, row) => <div key={row} ref={node => { tracks.current[row] = node; }} className="sb-photo-row" data-bloom-row={row} role="region" aria-label={`Baris foto ${row + 1}`} tabIndex={0} onPointerDown={event => {
        setPaused(true); dragged.current = false;
        if (event.pointerType === "mouse" && event.isPrimary && event.button === 0) drag.current = { node: event.currentTarget, x: event.clientX, y: event.clientY, left: event.currentTarget.scrollLeft, pointer: event.pointerId };
      }} onPointerMove={event => {
        const active = drag.current;
        if (!active) return;
        if (event.buttons === 0) { releaseDrag(); return; }
        const distance = event.clientX - active.x;
        if (Math.abs(distance) > 8 && Math.abs(distance) > Math.abs(event.clientY - active.y)) {
          dragged.current = true; active.node.setPointerCapture(active.pointer); active.node.scrollLeft = active.left - distance; event.preventDefault();
        }
      }} onPointerUp={releaseDrag} onPointerCancel={() => { releaseDrag(); dragged.current = false; }} onClickCapture={event => {
        if (dragged.current) { event.preventDefault(); event.stopPropagation(); dragged.current = false; }
      }} onWheel={() => setPaused(true)} onKeyDown={event => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") { setPaused(true); event.currentTarget.scrollBy({ left: event.key === "ArrowRight" ? 160 : -160, behavior: reduce ? "instant" : "smooth" }); event.preventDefault(); }
      }}>
        {indexes.map((index, position) => <button key={`${photos[index].src}-${index}`} type="button" className="sb-photo-card" data-bloom-photo={index} data-shape={(row === 0 ? position % 3 === 0 : position % 3 !== 0) ? "landscape" : "portrait"} aria-label={`Perbesar foto ${index + 1}`} onClick={event => open(index, event.currentTarget)}>
          <img className="sb-photo-image" src={photos[index].src} alt={photos[index].alt || `Foto ${index + 1}`} loading="lazy" decoding="async" draggable={false} onError={event => { event.currentTarget.hidden = true; }} />
          <img className="sb-photo-flower sb-photo-flower-top" src={asset("SudutBunga2.webp")} alt="" aria-hidden="true" loading="lazy" draggable={false} onError={hideBrokenImage} />
          <img className="sb-photo-flower sb-photo-flower-bottom" src={asset("SudutBunga.webp")} alt="" aria-hidden="true" loading="lazy" draggable={false} onError={hideBrokenImage} />
        </button>)}
      </div>)}
    </div>
    <div className="sb-gallery-caption"><p className="type-photo-caption">Sepotong waktu, sejuta kenangan.</p></div>
  </div>;
}

export default function BloomPhotoGallery({ photos }: { photos: Photo[] }) {
  return <PhotoLightbox photos={photos} prefix="soft-bloom" renderGallery={({ photos: items, openPhoto, isOpen }) => <PhotoRows photos={items} open={openPhoto} expanded={isOpen} />} />;
}
