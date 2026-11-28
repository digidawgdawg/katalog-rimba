"use client";

import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import PhotoFilmstrip from "@/components/shared/PhotoFilmstrip";
import ParallaxScene from "@/components/shared/ParallaxScene";
import type { InvitationConfig } from "@/lib/config-types";
import { imageSource } from "@/lib/image-source";
import { ASSET_BASE as BASE } from "@/lib/assets";

export default function GallerySection({ gallery }: { gallery: InvitationConfig["gallery"] }) {
  const photos = gallery.filter(item => imageSource(item.src));

  return (
    <section id="gallery" className="snap-section warm-gallery" data-warm-gallery aria-labelledby="gallery-title">
      <ParallaxScene layers={[
        { src: BASE + "/GalleryBg.webp", depth: 0.03, zIndex: 0 },
        { src: BASE + "/SakuraSprigSmall.webp", depth: 0.10, opacity: 0.85, zIndex: 1, box: { bottom: "0%", left: "-2%", width: "26%" } },
        { src: BASE + "/SakuraSprigSmall2.webp", depth: 0.11, opacity: 0.85, zIndex: 1, box: { bottom: "0%", right: "-2%", width: "26%", flipX: true } },
      ]} />
      <div className="paper-overlay" />
      <div className="warm-gallery-content">
        <p className="font-label warm-gallery-eyebrow" data-warm-reveal="rise">Lembar yang kami simpan</p>
        <h2 data-warm-reveal="rise" id="gallery-title" className="font-display warm-section-title">Kenangan Kami</h2>
        <p className="font-body warm-gallery-intro" data-warm-reveal="rise" data-warm-step="1">Potongan kecil dari perjalanan yang berarti besar bagi kami.</p>
        <PhotoLightbox photos={photos} prefix="warm" showNavigation={false} renderGallery={props => <PhotoFilmstrip {...props} />} />
        {photos.length > 0 && <p className="font-label warm-gallery-note">{photos.length} kenangan · Geser dan sentuh foto untuk melihat lebih dekat.</p>}
        {photos.length === 0 && <p className="font-body warm-gallery-note">Foto kenangan akan segera hadir.</p>}
      </div>
    </section>
  );
}
