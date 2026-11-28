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
import ClosingSection from "@/components/sections/ClosingSection";
import { InvitingSection, RundownSection } from "@/components/sections/PersonalSections";
import type { InvitationConfig } from "@/lib/config-types";

// Shared by the production page (server-rendered) and the studio /preview
// route (client-rendered from postMessage drafts).
export function renderSection(id: string, config: InvitationConfig) {
  const sectionConfig = withSectionPhotos(config, id);
  switch (id) {
    case "cover":
      return <CoverSection key="cover" couple={sectionConfig.couple} weddingDate={sectionConfig.weddingDate} />;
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
      return <RSVPSection key="rsvp" slug={sectionConfig.rsvp?.slug} supportWhatsapp={sectionConfig.support?.whatsapp} />;
    case "gift":
      return <GiftSection key="gift" bankAccounts={sectionConfig.bankAccounts} />;
    case "closing":
      return <ClosingSection key="closing" couple={sectionConfig.couple} gallery={sectionConfig.gallery} closing={sectionConfig.closing} />;
    case "rundown":
      return <RundownSection key="rundown" rundown={sectionConfig.rundown} eventLabels={{ akad: sectionConfig.events.akad.title, resepsi: sectionConfig.events.resepsi.title }} />;
    case "turut":
      return <InvitingSection key="turut" people={sectionConfig.turutMengundang} />;
    default:
      return null;
  }
}
