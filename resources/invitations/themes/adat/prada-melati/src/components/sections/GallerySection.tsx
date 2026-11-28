"use client";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import { PradaHeading, PradaPanel, PradaPhoto } from "@/components/shared/PradaComposition";
import type { InvitationConfig } from "@/lib/config-types";

export default function GallerySection({ gallery }: { gallery: InvitationConfig["gallery"] }) {
  return <PradaPanel id="gallery">
    <PradaHeading eyebrow="Potret kebahagiaan" title="Galeri Kenangan" />
    <p className="pm-intro" data-prada-reveal="copy">Momen sederhana yang menjadi istimewa, karena kita bersama.</p>
    <PhotoLightbox photos={gallery} renderGallery={({ photos, openPhoto }) => <div className="pm-gallery-grid">
      {photos.map((photo, index) => <button className="pm-gallery-photo" type="button" key={`${photo.src}-${index}`} aria-label={`Perbesar ${photo.alt || `foto ${index + 1}`}`} onClick={event => openPhoto(index, event.currentTarget)} data-prada-reveal="photo">
        <PradaPhoto src={photo.src} alt={photo.alt || `Momen ${index + 1}`} />
      </button>)}
    </div>} />
    <p className="pm-gallery-hint">Ketuk foto untuk melihat lebih dekat.</p>
  </PradaPanel>;
}
