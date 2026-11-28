import { useEffect, useRef, useState } from "react";
import type { GalleryTrackProps } from "../../../../../_shared/components/PhotoLightbox";
import type { Locale } from "../lib/config-types";
import { ImperialArt } from "./Ornaments";

type AlbumPhoto = GalleryTrackProps["photos"][number] & { index: number };

export default function GalleryAlbum({ photos, openPhoto, isOpen, locale }: GalleryTrackProps & { locale: Locale }) {
  const root = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const en = locale === "en", featuredIndex = photos.length > 2 ? 2 : 0;
  const indexed = photos.map((photo, index) => ({ ...photo, index }));
  const featured = indexed[featuredIndex];
  const remaining = indexed.filter(photo => photo.index !== featuredIndex);
  const rows = [0, 1, 2].map(row => {
    const items = remaining.filter((_, index) => index % 3 === row);
    return items.length ? items : indexed;
  });
  const originals = new Set<number>([featuredIndex]);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const shell = node.closest(".lx-master");
    let visible = false;
    const update = () => setRunning(visible && !document.hidden && !media.matches && shell?.getAttribute("data-animation") !== "off" && shell?.getAttribute("data-decoration-animation") !== "off");
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting); update();
    }, { root: node.closest(".lx-scroll"), threshold: 0 });
    observer?.observe(node);
    const attributes = typeof MutationObserver === "undefined" ? null : new MutationObserver(update);
    if (shell) attributes?.observe(shell, { attributes: true, attributeFilter: ["data-animation", "data-decoration-animation"] });
    media.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => { observer?.disconnect(); attributes?.disconnect(); media.removeEventListener("change", update); document.removeEventListener("visibilitychange", update); };
  }, []);

  function tile(photo: AlbumPhoto, key: string, original: boolean, wide: boolean, feature = false) {
    return <button type="button" key={key} className={`lx-gallery-photo lx-album-photo${feature ? " lx-gallery-feature" : ""}`} data-wide={wide ? "true" : undefined}
      data-gallery-original={original ? "true" : undefined} data-photo-index={photo.index} aria-hidden={!original ? true : undefined} tabIndex={original ? 0 : -1}
      aria-label={`${en ? "Enlarge photo" : "Perbesar foto"} ${photo.index + 1}`}
      onMouseDown={event => { if (!original) event.preventDefault(); }}
      onClick={event => openPhoto(photo.index, root.current?.querySelector<HTMLButtonElement>(`[data-gallery-original="true"][data-photo-index="${photo.index}"]`) ?? event.currentTarget)}>
      <span className="lx-photo-window"><img src={photo.src} alt={original ? photo.alt || `${en ? "Photo" : "Foto"} ${photo.index + 1}` : ""} loading="lazy" decoding="async" draggable={false} /></span>
      <ImperialArt kind="frame" />
    </button>;
  }

  if (!featured) return null;
  return <div ref={root} className="lx-gallery-album" data-photo-count={photos.length} data-running={running && !isOpen ? "true" : "false"} data-album-keyboard={keyboard ? "true" : undefined}
    onFocusCapture={event => { if ((event.target as HTMLElement).matches('[data-gallery-original="true"]:focus-visible')) setKeyboard(true); }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setKeyboard(false); }}>
    <div className="lx-album-collage">
      <div className="lx-album-feature">{tile(featured, "featured", true, false, true)}</div>
      {photos.length > 1 && rows.map((row, rowIndex) => <div className={`lx-album-row lx-album-row-${rowIndex + 1}`} key={rowIndex} data-gallery-row={rowIndex + 1} role="group" aria-label={en ? `Photo row ${rowIndex + 1}` : `Baris foto ${rowIndex + 1}`}>
        <div className="lx-album-rail">{(rowIndex === 2 ? [0] : [0, 1]).map(copy => <div className="lx-album-group" key={copy} aria-hidden={copy === 1 ? true : undefined}>
          {Array.from({ length: rowIndex === 2 ? row.length : Math.max(4, row.length) }, (_, index) => {
            const photo = row[index % row.length];
            const original = copy === 0 && index < row.length && !originals.has(photo.index);
            if (original) originals.add(photo.index);
            const wide = rowIndex === 0 ? index % 2 === 1 : rowIndex === 1 ? index % 2 === 0 : index % 3 !== 0;
            return tile(photo, `${copy}-${index}`, original, wide);
          })}
        </div>)}</div>
      </div>)}
    </div>
    <div className="lx-album-caption"><p>{en ? "Little moments, a lifetime of memories." : "Momen kecil, kenangan selamanya."}</p>
    </div>
  </div>;
}
