import { useRef, useState } from "react";
import type { GalleryTrackProps } from "../../../../../_shared/components/PhotoLightbox";
import type { Locale } from "../lib/config-types";
import { ImperialArt } from "./Ornaments";

type AlbumPhoto = GalleryTrackProps["photos"][number] & { index: number };

/** Photos shown before the album is expanded; the rest stay rendered for the lightbox and assistive tech. */
export const ALBUM_PREVIEW_COUNT = 7;

/**
 * Moon-gate album: one arched feature photograph, then the rest as staggered
 * arched pairs. Every photograph appears exactly once, so nothing drifts or repeats.
 */
export default function GalleryAlbum({ photos, openPhoto, locale }: GalleryTrackProps & { locale: Locale }) {
  const root = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const en = locale === "en";
  const indexed: AlbumPhoto[] = photos.map((photo, index) => ({ ...photo, index }));
  const pairLayout = indexed.length === 2;
  /** The cover already shows the first photo, so a longer album opens on the second. */
  const featuredIndex = indexed.length > 2 ? 1 : 0;
  const featured = pairLayout ? undefined : indexed[featuredIndex];
  const grid = pairLayout ? indexed : indexed.filter(photo => photo.index !== featuredIndex);
  const hidden = Math.max(0, indexed.length - ALBUM_PREVIEW_COUNT);

  function tile(photo: AlbumPhoto, feature = false) {
    const collapsed = !expanded && photo.index >= ALBUM_PREVIEW_COUNT;
    return <button type="button" key={photo.index} className={`lx-gallery-photo lx-album-photo${feature ? " lx-gallery-feature" : ""}`}
      data-gallery-original="true" data-photo-index={photo.index} data-album-collapsed={collapsed ? "true" : undefined}
      aria-label={`${en ? "Enlarge photo" : "Perbesar foto"} ${photo.index + 1}`}
      onClick={event => openPhoto(photo.index, event.currentTarget)}>
      <span className="lx-photo-window"><img src={photo.src} alt={photo.alt || `${en ? "Photo" : "Foto"} ${photo.index + 1}`} loading="lazy" decoding="async" draggable={false} /></span>
      {feature && <ImperialArt kind="frame" />}
    </button>;
  }

  if (!indexed.length) return null;
  return <div ref={root} className="lx-gallery-album" data-photo-count={photos.length} data-album-layout={pairLayout ? "pair" : "feature"} data-album-expanded={expanded ? "true" : undefined}>
    {featured && <div className="lx-album-feature">{tile(featured, true)}</div>}
    {grid.length > 0 && <div className="lx-album-grid" data-odd={grid.length % 2 === 1 ? "true" : undefined}>{grid.map(photo => tile(photo))}</div>}
    {hidden > 0 && !expanded && <button type="button" className="lx-album-more lx-button lx-button-outline" onClick={() => setExpanded(true)}>
      {en ? `See all photos (${indexed.length})` : `Lihat semua foto (${indexed.length})`}
    </button>}
    <div className="lx-album-caption"><p>{en ? "Little moments, a lifetime of memories." : "Momen kecil, kenangan selamanya."}</p></div>
  </div>;
}
