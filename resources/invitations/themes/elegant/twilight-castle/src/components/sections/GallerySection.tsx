"use client";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import ElegantPhotoRows from "../../../../../../_shared/components/ElegantPhotoRows";
import TwilightTitle from "@/components/shared/TwilightTitle";
import RoyalCrest from "@/components/shared/RoyalCrest";
import SectionCastleDecor from "@/components/shared/SectionCastleDecor";
import Stardust from "@/components/shared/Stardust";
import SceneBackground from "@/components/shared/SceneBackground";
import type { InvitationConfig } from "@/lib/config-types";

export default function GallerySection({gallery}:{gallery:InvitationConfig["gallery"]}){
  return <section id="gallery" className="snap-section flow-section reveal-scope twilight-royal-scene twilight-album-scene">
    <SceneBackground file="DuniaIstana.webp" scrim={0.5} edgeFade/>
    <Stardust count={22}/>
    <SectionCastleDecor/>
    <div className="twilight-album-content">
      <div className="twilight-album-heading" data-twilight-reveal="copy"><RoyalCrest/><TwilightTitle serif>Kenangan Kami</TwilightTitle></div>
      <PhotoLightbox photos={gallery} renderGallery={props=><ElegantPhotoRows {...props} prefix="tc" locale="id"/>}/>
    </div>
  </section>;
}
