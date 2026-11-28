"use client";
import InvitationVideo from '../../../../../../_shared/components/InvitationVideo';
import { withSectionPhotos } from '../../../../../../_shared/lib/section-photos';
import { enabledSlides } from '../../../../../../_shared/lib/slideshow-state.mjs';
import { Fragment } from "react";
import MusicPlayer from "@/components/shared/MusicPlayer";
import DesktopCover from "@/components/shared/DesktopCover";
import VideoBackdrop from "@/components/shared/VideoBackdrop";
import RevealController from "@/components/shared/RevealController";
import CoverSection from "@/components/sections/CoverSection";
import GreetingSection from "@/components/sections/GreetingSection";
import CoupleSection from "@/components/sections/CoupleSection";
import LoveStorySection from "@/components/sections/LoveStorySection";
import EventSection from "@/components/sections/EventSection";
import DressCodeSection from "@/components/sections/DressCodeSection";
import GallerySection from "@/components/sections/GallerySection";
import RSVPSection from "@/components/sections/RSVPSection";
import GiftSection from "@/components/sections/GiftSection";
import RundownSection from "@/components/sections/RundownSection";
import TurutMengundangSection from "@/components/sections/TurutMengundangSection";
import ClosingSection from "@/components/sections/ClosingSection";
import type { InvitationConfig } from "@/lib/config-types";
import type { ResponseData } from "../../../../../../_shared/lib/useRimbaRenderer";
import { backdropMedia } from "@/lib/backdrop-media";

// Section ids this theme ships. Studio drafts may carry ids from other
// templates — unknown ids must be skipped here, or they'd render as empty
// slots with doubled seams.
const KNOWN_SECTIONS = new Set([
  "cover", "greeting", "couple", "lovestory", "akad", "resepsi",
  "dresscode", "gallery", "rsvp", "gift", "rundown", "turut", "closing",
]);

export default function InvitationExperience({
  config,
  initiallyOpen = false,
  submitResponse,
  videoUrl,
}: {
  config: InvitationConfig;
  /** @deprecated All sections now use native scrolling. */
  initiallyOpen?: boolean;
  submitResponse?: (data: ResponseData) => Promise<void>;
  videoUrl?: string | null;
}) {
  // Tiga section terbaru (lovestory/rundown/turut) belum ada di draft studio
  // lama: id-nya bisa aktif sementara datanya kosong. Saring DI SINI, bukan
  // dengan me-return null di renderSection — jumlah sectionIds yang menentukan
  // jahitan antar-section, jadi slot kosong akan meninggalkan seam dobel.
  const hasContent = (id: string) => {
    switch (id) {
      case "lovestory":
        return (config.loveStory?.length ?? 0) > 0;
      case "rundown":
        return (config.rundown?.akad.length ?? 0) + (config.rundown?.resepsi.length ?? 0) > 0;
      case "turut":
        return (config.turutMengundang?.length ?? 0) > 0;
      default:
        return true;
    }
  };

  const enabledSections: string[] = enabledSlides({slides:Array.from(KNOWN_SECTIONS).concat("video").map(id=>({id,title:id}))},config,videoUrl)
    .map((slide:{id:string})=>slide.id).filter((id:string)=>id==="video"||hasContent(id));
  const sectionIds = [...enabledSections.filter(id => id !== "closing"), ...enabledSections.filter(id => id === "closing")];
  const backdrop = backdropMedia(config, videoUrl);

  function renderSection(id: string) {
  const sectionConfig = withSectionPhotos(config, id);
    switch (id) {
      case "video":
        return <section key="video" id="video" className="snap-section flow-section reveal-scope"><div className="section-shell"><h2 className="noir-title" data-noir-reveal="rise">Cerita dalam Gerak</h2><InvitationVideo src={videoUrl ?? ""} poster={backdrop.poster || undefined} controls playsInline preload="metadata" style={{width:"100%",maxHeight:"60svh",objectFit:"contain"}} /></div></section>;
      case "cover":
        return <CoverSection key="cover" couple={sectionConfig.couple} weddingDate={sectionConfig.weddingDate} title={sectionConfig.coverTitle} />;
      case "greeting":
        return <GreetingSection key="greeting" couple={sectionConfig.couple} greeting={sectionConfig.greeting} />;
      case "couple":
        return <CoupleSection key="couple" couple={sectionConfig.couple} />;
      case "lovestory":
        return <LoveStorySection key="lovestory" loveStory={sectionConfig.loveStory ?? []} />;
      case "akad":
        return <EventSection key="akad" couple={sectionConfig.couple} event={sectionConfig.events.akad} index={0} sectionId="akad" />;
      case "resepsi":
        return <EventSection key="resepsi" couple={sectionConfig.couple} event={sectionConfig.events.resepsi} index={1} sectionId="resepsi" />;
      case "dresscode":
        return <DressCodeSection key="dresscode" dressCode={sectionConfig.dressCode} />;
      case "gallery":
        return <GallerySection key="gallery" gallery={sectionConfig.gallery} />;
      case "rsvp":
        return <RSVPSection key="rsvp" slug={sectionConfig.rsvp?.slug} submitResponse={submitResponse} />;
      case "gift":
        return <GiftSection key="gift" bankAccounts={sectionConfig.bankAccounts} />;
      case "rundown":
        return <RundownSection key="rundown" rundown={sectionConfig.rundown ?? { akad: [], resepsi: [] }} />;
      case "turut":
        return <TurutMengundangSection key="turut" turutMengundang={sectionConfig.turutMengundang ?? []} />;
      case "closing":
        return <ClosingSection key="closing" couple={sectionConfig.couple} closing={sectionConfig.closing} />;
      default:
        return null;
    }
  }

  return (
    <div className="app-shell noir-edition">
      

      <div
        id="invitation-content"
        style={{ display: "contents" }}
      >
        {/* Panel cover dekoratif — hanya tampil di layar lebar (PC/laptop).
            Video sendiri (lihat DesktopCover.tsx) — TIDAK boleh berbagi satu
            video dengan kolom kanan, itu bikin videonya meregang lintas kedua
            kolom (bug feedback owner 2026-08-01). */}
        <DesktopCover couple={config.couple} weddingDate={config.weddingDate} coverVideo={{ src: backdrop.src }} poster={backdrop.poster} title={config.coverTitle} />

        {/* Undangan: kolom sempit fokus-HP; di desktop discroll di sisi kanan */}
        <main className="content-scroll">
          {config.music && (config.music.src || config.music.file) && <MusicPlayer music={config.music} />}
          <div className="snap-container">
            {/* Video latar TUNGGAL untuk seluruh kolom ini — sticky, terkurung
                lebar .content-scroll (sempit di desktop, penuh di HP). Terus
                main tanpa restart saat berpindah section. */}
            <VideoBackdrop video={{ src: backdrop.src }} poster={backdrop.poster} />
            {/* Pemicu entrance dekorasi saat tiap section pertama masuk viewport */}
            <RevealController />
            {sectionIds.map((id) => (
              <Fragment key={id}>
                {renderSection(id)}
              </Fragment>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
