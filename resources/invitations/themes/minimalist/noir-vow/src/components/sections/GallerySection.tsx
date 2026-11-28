"use client";
import { rhythmVars } from "@/lib/rhythm";
import MinimalistGallery from "../../../../../../_shared/components/MinimalistGallery";
import type { InvitationConfig } from "@/lib/config-types";

export default function GallerySection({ gallery }: { gallery: InvitationConfig["gallery"] }) {
  if (!gallery.length) { return null; }
  return <section style={rhythmVars("gallery")} id="gallery" className="snap-section flow-section reveal-scope noir-gallery">
    <div className="section-shell"><h2 data-noir-reveal="rise" className="noir-title">Kenangan Kami</h2>
      <div className="noir-gallery-album" data-noir-reveal="album"><MinimalistGallery photos={gallery} /></div>
    </div>
  </section>;
}
