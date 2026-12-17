import { memo } from "react";
import { withSectionPhotos } from "../../../../../_shared/lib/section-photos";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import CoverSection from "./sections/CoverSection";
import HeroSection from "./sections/HeroSection";
import CountdownSection from "./sections/CountdownSection";
import QuoteSection from "./sections/QuoteSection";
import CoupleSection from "./sections/CoupleSection";
import GallerySection from "./sections/GallerySection";
import FilmSection from "./sections/FilmSection";
import EventSection from "./sections/EventSection";
import DressCodeSection from "./sections/DressCodeSection";
import RundownSection from "./sections/RundownSection";
import StorySection from "./sections/StorySection";
import GiftSection from "./sections/GiftSection";
import PhotoFrameSection from "./sections/PhotoFrameSection";
import WishesSection from "./sections/WishesSection";
import ThanksSection from "./sections/ThanksSection";
import ClosingSection from "./sections/ClosingSection";

type Props = {id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;navigate:(id:string,open?:boolean)=>void};

/** A section's own photo choice wins; the shared gallery is the fallback. */
const photoFor=(config:InvitationConfig,section:string,last=false)=>{const list=withSectionPhotos(config,section).gallery;return (last?list[list.length-1]:list[0])?.src;};

function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,navigate}:Props) {
  switch(id){
    case "cover":return <CoverSection couple={config.couple} weddingDate={config.weddingDate} title={config.coverTitle} guest={guest} locale={locale} photo={photoFor(config,"cover")} onOpen={()=>navigate("hero",true)}/>;
    case "hero":return <HeroSection config={config} locale={locale} photo={photoFor(config,"hero",true)}/>;
    case "countdown":return <CountdownSection config={config} locale={locale}/>;
    case "quote":return <QuoteSection couple={config.couple}/>;
    case "greeting":return <CoupleSection config={withSectionPhotos(config,"couple")} locale={locale}/>;
    case "gallery":return <GallerySection photos={withSectionPhotos(config,"gallery").gallery} locale={locale} limit={config.entitlements.photos}/>;
    case "video":return <FilmSection src={videoUrl} poster={photoFor(config,"video")} locale={locale} mode={mode}/>;
    case "akad":return <EventSection config={config} locale={locale}/>;
    case "dresscode":return <DressCodeSection config={config} locale={locale}/>;
    case "extras":return <RundownSection config={config} locale={locale}/>;
    case "lovestory":return <StorySection chapters={withSectionPhotos(config,"lovestory").loveStory} locale={locale}/>;
    case "gift":return <GiftSection config={config} locale={locale} mode={mode}/>;
    case "guestinfo":return <PhotoFrameSection config={config} locale={locale}/>;
    case "rsvp":return <WishesSection locale={locale} mode={mode} guest={guest} deadline={config.entitlements.customStyle?config.rsvpDeadline:""} submitResponse={submitResponse}/>;
    case "thanks":return <ThanksSection config={config} locale={locale}/>;
    case "closing":return <ClosingSection config={config} locale={locale} photo={photoFor(config,"closing",true)}/>;
    default:return null;
  }
}
export default memo(RenderSection);
