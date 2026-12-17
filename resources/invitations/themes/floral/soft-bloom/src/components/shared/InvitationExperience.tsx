"use client";
import { withSectionPhotos } from '../../../../../../_shared/lib/section-photos';
import { enabledSlides } from '../../../../../../_shared/lib/slideshow-state.mjs';
import { Fragment } from "react";
import type { ResponseData } from "../../../../../../_shared/lib/useRimbaRenderer";
import MusicPlayer from "@/components/shared/MusicPlayer";
import DesktopCover from "@/components/shared/DesktopCover";
import PaperBackdrop from "@/components/shared/PaperBackdrop";
import RevealController from "@/components/shared/RevealController";
import SectionSeam from "@/components/shared/SectionSeam";
import CoverSection from "@/components/sections/CoverSection";
import GreetingSection from "@/components/sections/GreetingSection";
import CoupleSection from "@/components/sections/CoupleSection";
import LoveStorySection from "@/components/sections/LoveStorySection";
import EventSection from "@/components/sections/EventSection";
import DressCodeSection from "@/components/sections/DressCodeSection";
import GallerySection from "@/components/sections/GallerySection";
import VideoSection from "@/components/sections/VideoSection";
import RSVPSection from "@/components/sections/RSVPSection";
import GiftSection from "@/components/sections/GiftSection";
import RundownSection from "@/components/sections/RundownSection";
import TurutMengundangSection from "@/components/sections/TurutMengundangSection";
import ClosingSection from "@/components/sections/ClosingSection";
import type { InvitationConfig } from "@/lib/config-types";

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
  submitResponse, videoUrl, integrated = false,
}: {
  config: InvitationConfig;
  /** @deprecated All sections now use native scrolling. */
  initiallyOpen?: boolean;
  submitResponse?: (data: ResponseData) => Promise<void>;
  videoUrl?: string | null;
  integrated?: boolean;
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

  const sectionIds: string[] = enabledSlides({slides:[...KNOWN_SECTIONS,"video"].map(id=>({id,title:id}))},config,videoUrl)
    .map((slide:{id:string})=>slide.id).filter((id:string)=>id==="video"||hasContent(id));

  function renderSection(id: string) {
  const sectionConfig = withSectionPhotos(config, id);
    switch (id) {
      case "video":
        return <VideoSection key="video" src={videoUrl ?? ""} poster={sectionConfig.gallery[0]?.src} names={`${config.couple.groom.name} & ${config.couple.bride.name}`} />;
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
    <div className="app-shell">
      

      <div
        id="invitation-content"
        style={{ display: "contents" }}
      >
        {/* Panel cover dekoratif — hanya tampil di layar lebar (PC/laptop) */}
        <DesktopCover couple={config.couple} weddingDate={config.weddingDate} title={config.coverTitle} />

        {/* Undangan: kolom sempit fokus-HP; di desktop discroll di sisi kanan */}
        <main className="content-scroll">
          {config.music && (config.music.src || config.music.file || (!integrated && !config.rsvp)) && <MusicPlayer music={config.music} />}
          <div className="snap-container">
            {/* Latar kertas menerus — menyatukan seluruh section jadi satu dunia */}
            <PaperBackdrop />
            {/* Pemicu entrance dekorasi saat tiap section pertama masuk viewport */}
            <RevealController initiallyOpen={initiallyOpen || !integrated} sceneKey={`${sectionIds.join("|")}:${Boolean(videoUrl)}`} />
            {sectionIds.map((id, i) => (
              <Fragment key={id}>
                {renderSection(id)}
                {/* Jahitan bunga menyambung ke section berikutnya */}
                {i < sectionIds.length - 1 && <SectionSeam index={i} total={sectionIds.length - 1} to={sectionIds[i + 1]} />}
              </Fragment>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
