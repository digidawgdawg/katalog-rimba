"use client";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import { KencanaHeading, KencanaMotion, KencanaPhoto } from "@/components/shared/KencanaComposition";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";
export default function GallerySection({ gallery }: { gallery: InvitationConfig["gallery"] }) {
  return <section id="gallery" className="snap-section flow-section ik-section ik-gallery" style={rhythmVars("gallery")}>
    <div className="section-shell"><KencanaMotion>
      <KencanaHeading eyebrow="Sejenak yang menjadi selamanya">Galeri Kenangan</KencanaHeading>
      <p className="ik-gallery-intro" data-kencana-reveal="copy">Potongan bahagia dari perjalanan kami. Ketuk foto untuk melihat lebih dekat.</p>
      <PhotoLightbox photos={gallery} renderGallery={({ photos, openPhoto }) => <div className="ik-gallery-grid">
        {photos.map((photo, index) => <button className="ik-gallery-photo" type="button" key={`${photo.src}-${index}`} aria-label={`Perbesar foto ${index + 1}`} onClick={event => openPhoto(index, event.currentTarget)} data-kencana-reveal="photo">
          <KencanaPhoto src={photo.src} alt={photo.alt || `Momen ${index + 1}`} />
        </button>)}
      </div>} />
    </KencanaMotion></div>
  </section>;
}
