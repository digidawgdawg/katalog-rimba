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
import RSVPSection from "@/components/sections/RSVPSection";
import GiftSection from "@/components/sections/GiftSection";
import RundownSection from "@/components/sections/RundownSection";
import TurutMengundangSection from "@/components/sections/TurutMengundangSection";
import ClosingSection from "@/components/sections/ClosingSection";
import VideoSection from "@/components/sections/VideoSection";
import type { InvitationConfig, SectionId } from "@/lib/config-types";

function assertNever(value: never): never {
  throw new Error(`Unsupported invitation section: ${value}`);
}

export default function InvitationExperience({ config, initiallyOpen = false, submitResponse, videoUrl, integrated = false }: {
  config: InvitationConfig; initiallyOpen?: boolean;
  submitResponse?: (data: ResponseData) => Promise<void>; videoUrl?: string | null; integrated?: boolean;
}) {
  const known = new Set(["cover", "greeting", "couple", "lovestory", "akad", "resepsi", "dresscode", "gallery", "rsvp", "gift", "rundown", "turut", "closing"]);
  const sectionIds: (SectionId|"video")[] = enabledSlides({slides:[...known,"video"].map(id=>({id,title:id}))},config,videoUrl).map((slide:{id:SectionId|"video"})=>slide.id);

  function renderSection(id: SectionId|"video") {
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
        return <LoveStorySection key="lovestory" loveStory={sectionConfig.loveStory} />;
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
        return <RundownSection key="rundown" rundown={sectionConfig.rundown} />;
      case "turut":
        return <TurutMengundangSection key="turut" turutMengundang={sectionConfig.turutMengundang} />;
      case "closing":
        return <ClosingSection key="closing" couple={sectionConfig.couple} closing={sectionConfig.closing} />;
    }

    return assertNever(id);
  }

  return (
    <div className="app-shell pavilion-motion-root">
      

      <div
        id="invitation-content"
        data-invitation-content="true"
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
            <RevealController sectionKey={sectionIds.join(",")} />
            {/* Batas antar-section dilarutkan dua arah: edgeFade dari dalam tiap
                SceneBackground + jahitan awan-bunga yang menumpuk di garis batas */}
            {sectionIds.map((id, i) => (
              <Fragment key={id}>
                {renderSection(id)}
                {i < sectionIds.length - 1 && <SectionSeam index={i} />}
              </Fragment>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
