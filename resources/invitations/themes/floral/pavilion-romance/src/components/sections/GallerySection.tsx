"use client";

import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import TopFrame from "@/components/shared/TopFrame";
import FloralTitle from "@/components/shared/FloralTitle";
import SceneBackground from "@/components/shared/SceneBackground";
import PavilionPhotoRows from "@/components/shared/PavilionPhotoRows";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import { invitationPhoto } from "@/lib/invitation-media";
import type { InvitationConfig } from "@/lib/config-types";

export default function GallerySection({ gallery }: { gallery: InvitationConfig["gallery"] }) {
  const photos = gallery.filter(photo => photo.src.trim()).map(photo => ({
    ...photo,
    src: /^([a-z][a-z\d+.-]*:|\/)/i.test(photo.src) ? photo.src : invitationPhoto(photo.src),
  })).filter(photo => safeUrl(photo.src, true));

  return <section id="gallery" className="snap-section flow-section reveal-scope pavilion-gallery-section" aria-labelledby="pavilion-gallery-heading">
    <SceneBackground file="LatarBotanicalBokeh.webp" scrim={0.68} edgeFade />
    <TopFrame maxWidth={408} opacity={0.75} zIndex={1} />
    <header className="pavilion-section-heading">
      <FloralTitle serif><span id="pavilion-gallery-heading">Kenangan Kami</span></FloralTitle>
      <p>Potongan waktu, sejuta cerita.</p>
    </header>
    <PhotoLightbox photos={photos} prefix="pavilion" renderGallery={props => <PavilionPhotoRows {...props} />} />
  </section>;
}
