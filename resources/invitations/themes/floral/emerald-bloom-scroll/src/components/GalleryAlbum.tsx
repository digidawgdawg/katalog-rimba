import { useEffect, useRef, useState } from "react";
import type { GalleryTrackProps } from "../../../../../_shared/components/PhotoLightbox";
import type { Locale } from "../lib/config-types";
import BotanicalSpray from "./BotanicalSpray";

type AlbumPhoto = GalleryTrackProps["photos"][number] & { index: number };

export default function GalleryAlbum({ photos, openPhoto, isOpen, locale }: GalleryTrackProps & { locale: Locale }) {
  const root = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const en = locale === "en", split = Math.ceil(photos.length / 2);
  const indexed = photos.map((photo, index) => ({ ...photo, index }));
  const rows = [indexed.slice(0, split), indexed.slice(split)];

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const shell = node.closest(".eb-master");
    let visible = false;
    const update = () => setRunning(visible && !document.hidden && !media.matches && shell?.getAttribute("data-animation") !== "off" && shell?.getAttribute("data-decoration-animation") !== "off");
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting); update();
    }, { root: node.closest(".eb-scroll"), threshold: 0 });
    observer?.observe(node);
    const attributes = typeof MutationObserver === "undefined" ? null : new MutationObserver(update);
    if (shell) attributes?.observe(shell, { attributes: true, attributeFilter: ["data-animation", "data-decoration-animation"] });
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(entries => {
      for (const entry of entries) {
        const rail = (entry.target as HTMLElement).parentElement;
        const minimum = rail?.closest('[data-gallery-row="2"]') ? 52 : 46;
        rail?.style.setProperty("--eb-album-duration", `${Math.max(minimum, entry.contentRect.width / 18).toFixed(1)}s`);
      }
    });
    node.querySelectorAll<HTMLElement>('.eb-album-group:not([aria-hidden])').forEach(group => resize?.observe(group));
    media.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => { observer?.disconnect(); attributes?.disconnect(); resize?.disconnect(); media.removeEventListener("change", update); document.removeEventListener("visibilitychange", update); };
  }, [photos.length]);

  useEffect(() => {
    if (!keyboard || !(document.activeElement instanceof HTMLElement) || !root.current?.contains(document.activeElement)) return;
    document.activeElement.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  }, [keyboard]);

  function tile(photo: AlbumPhoto, key: string, original: boolean, wide: boolean) {
    return <button type="button" key={key} className="eb-gallery-photo eb-album-photo" data-wide={wide ? "true" : undefined}
      data-gallery-original={original ? "true" : undefined} data-photo-index={photo.index} aria-hidden={!original ? true : undefined} tabIndex={original ? 0 : -1}
      aria-label={`${en ? "Enlarge photo" : "Perbesar foto"} ${photo.index + 1}`}
      onMouseDown={event => { if (!original) event.preventDefault(); }}
      onClick={event => openPhoto(photo.index, root.current?.querySelector<HTMLButtonElement>(`[data-gallery-original="true"][data-photo-index="${photo.index}"]`) ?? event.currentTarget)}>
      <span className="eb-photo-window"><img src={photo.src} alt={original ? photo.alt || `${en ? "Photo" : "Foto"} ${photo.index + 1}` : ""} loading="lazy" decoding="async" draggable={false}/></span>
      <span className="eb-album-corner eb-album-corner-top" aria-hidden="true"><BotanicalSpray compact/></span>
      <span className="eb-album-corner eb-album-corner-bottom" aria-hidden="true"><BotanicalSpray compact/></span>
    </button>;
  }

  if (!photos.length) return null;
  return <div ref={root} className="eb-gallery-album" data-photo-count={photos.length} data-running={running && !isOpen ? "true" : "false"} data-album-keyboard={keyboard ? "true" : undefined}
    onFocusCapture={event => { if ((event.target as HTMLElement).matches('[data-gallery-original="true"]:focus-visible')) setKeyboard(true); }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setKeyboard(false); }}>
    {photos.length === 1 ? <div className="eb-album-single">{tile(indexed[0], "single", true, false)}</div> : <div className="eb-photo-rows">{rows.map((row, rowIndex) => row.length > 0 &&
      <div className="eb-album-row" key={rowIndex} data-gallery-row={rowIndex + 1} role="group" aria-label={en ? `Photo row ${rowIndex + 1}` : `Baris foto ${rowIndex + 1}`}>
        <div className="eb-album-rail">{[0, 1].map(copy => <div className="eb-album-group" key={copy} aria-hidden={copy === 1 ? true : undefined}>
          {Array.from({ length: Math.max(4, row.length) }, (_, index) => {
            const photo = row[index % row.length], original = copy === 0 && index < row.length;
            const wide = rowIndex === 0 ? index % 4 === 0 || index % 4 === 3 : index % 4 === 1 || index % 4 === 2;
            return tile(photo, `${copy}-${index}`, original, wide);
          })}
        </div>)}</div>
      </div>)}</div>}
    <div className="eb-album-caption"><p>{en ? "A little of us, a lifetime of memories." : "Sepotong kisah, kenangan selamanya."}</p></div>
  </div>;
}
