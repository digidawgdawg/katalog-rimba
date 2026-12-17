import { withSectionPhotos } from '../../../../../_shared/lib/section-photos';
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
import type { InvitationConfig } from "@/lib/config-types";
import type { ResponseData } from "../../../../../_shared/lib/useRimbaRenderer";

export function renderSection(id: string, config: InvitationConfig, options: {videoUrl?: string | null; mode?: "catalog" | "private" | "public"; submitResponse?: (data: ResponseData) => Promise<void>} = {}) {
  const sectionConfig = withSectionPhotos(config, id);
  switch (id) {
    case "cover": return <CoverSection couple={sectionConfig.couple} weddingDate={sectionConfig.weddingDate} title={sectionConfig.coverTitle} />;
    case "greeting": return <GreetingSection couple={sectionConfig.couple} greeting={sectionConfig.greeting} />;
    case "couple": return <CoupleSection couple={sectionConfig.couple} />;
    case "lovestory": return <LoveStorySection loveStory={sectionConfig.loveStory ?? []} />;
    case "akad": case "resepsi": return <EventSection couple={sectionConfig.couple} event={sectionConfig.events[id]} index={id === "akad" ? 0 : 1} sectionId={id} />;
    case "dresscode": return <DressCodeSection dressCode={sectionConfig.dressCode} />;
    case "gallery": return <GallerySection gallery={sectionConfig.gallery} />;
    case "rsvp": return <RSVPSection mode={options.mode} submitResponse={options.submitResponse} />;
    case "gift": return <GiftSection bankAccounts={sectionConfig.bankAccounts} />;
    case "rundown": return <RundownSection rundown={sectionConfig.rundown ?? {akad:[], resepsi:[]}} />;
    case "turut": return <TurutMengundangSection turutMengundang={sectionConfig.turutMengundang ?? []} />;
    case "closing": return <ClosingSection couple={sectionConfig.couple} closing={sectionConfig.closing} />;
    case "video": return <VideoSection src={options.videoUrl} poster={sectionConfig.sectionPhotos?.video?.[0]?.src} names={`${sectionConfig.couple.groom.name} & ${sectionConfig.couple.bride.name}`} />;
    default: return null;
  }
}
