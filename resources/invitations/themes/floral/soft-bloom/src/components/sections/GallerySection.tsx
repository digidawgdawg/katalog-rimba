"use client";
import BloomPhotoGallery from "@/components/shared/BloomPhotoGallery";



import TopFrame from "@/components/shared/TopFrame";
import FloralTitle from "@/components/shared/FloralTitle";
import Butterflies from "@/components/shared/Butterflies";
import FallingFlowers from "@/components/shared/FallingFlowers";
import FloralDivider from "@/components/shared/FloralDivider";
import SceneBackground from "@/components/shared/SceneBackground";


import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";

// Kemiringan polaroid selang-seling → terasa scrapbook tertempel, bukan grid kaku.

export default function GallerySection({ gallery }: { gallery: InvitationConfig["gallery"] }) {
  return (
    <section
      id="gallery"
      className="snap-section flow-section reveal-scope"
      style={rhythmVars("gallery")}
    >
      <SceneBackground file="LatarLangit.webp" scrim={0.42} edgeFade />
      <TopFrame opacity={0.85} zIndex={1} />
      <Butterflies count={2} zIndex={2} />
      <FallingFlowers count={6} zIndex={3} />

      <div className="section-shell">
        <p className="type-eyebrow">
          Galeri
        </p>

        <FloralTitle serif>
          Kenangan Kami
        </FloralTitle>

        <FloralDivider width="66vw" maxWidth={340} />

        {/* Grid polaroid — gutter-nya --space-md supaya sama dengan jarak
            antar-kartu di section lain; lebarnya boleh melebihi --content-max
            (lihat width:"wide" di rhythm.ts) karena ini grid, bukan kolom teks. */}
        <BloomPhotoGallery photos={gallery}/>

        {/* Penutup grid — pembatas bunga dibalik, menggemakan pembuka */}
        <FloralDivider width="66vw" maxWidth={340} style={{ transform: "scaleY(-1)" }} />
      </div>
    </section>
  );
}
