import { withSectionPhotos } from '../../../../../_shared/lib/section-photos';
import { memo } from "react";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { Flourish, LineIcon } from "./Ornaments";
import GreetingSection from "./sections/GreetingSection";
import CoupleSection from "./sections/CoupleSection";
import EventSection from "./sections/EventSection";
import AgendaSection from "./sections/AgendaSection";
import CoverSection from "./sections/CoverSection";
import GallerySection from "./sections/GallerySection";
import LoveStorySection from "./sections/LoveStorySection";
import DressCodeSection from "./sections/DressCodeSection";
import GiftSection from "./sections/GiftSection";
import RSVPSection from "./sections/RSVPSection";
import VideoSection from "./sections/VideoSection";
import ClosingSection from "./sections/ClosingSection";


function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,navigate,animated=true}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;navigate:(id:string,open?:boolean)=>void;animated?:boolean}) {
  const sectionConfig = withSectionPhotos(config, id);
  const t=getCopy(locale),couple=sectionConfig.couple;
  if(id==="cover")return <CoverSection couple={couple} weddingDate={sectionConfig.weddingDate} title={sectionConfig.coverTitle} guest={guest} heroSrc={sectionConfig.gallery[0]?.src} musicTitle={sectionConfig.music.title} locale={locale} onOpen={()=>navigate("greeting",true)}/>;
  if(id==="greeting")return <GreetingSection config={sectionConfig} locale={locale}/>;
  if(id==="couple")return <CoupleSection couple={couple} locale={locale}/>;
  if(id==="akad"||id==="resepsi")return <EventSection config={sectionConfig} id={id} locale={locale} mode={mode}/>;
  if(id==="extras")return <AgendaSection config={sectionConfig} locale={locale} animated={animated}/>;
  if(id==="lovestory")return <LoveStorySection chapters={sectionConfig.loveStory} locale={locale}/>;
  if(id==="gallery")return <GallerySection photos={sectionConfig.gallery} locale={locale}/>;
  if(id==="dresscode")return <DressCodeSection config={sectionConfig} locale={locale}/>;
  if(id==="gift")return <GiftSection config={sectionConfig} locale={locale} mode={mode}/>;
  if(id==="video")return <VideoSection src={videoUrl} poster={sectionConfig.gallery[0]?.src} locale={locale} mode={mode}/>;
  if(id==="rsvp")return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={sectionConfig.entitlements.customStyle?sectionConfig.rsvpDeadline:""} submitResponse={submitResponse}/>;
  if(id==="guestinfo") {
    const info=sectionConfig.entitlements.customStyle?sectionConfig.guestInfo:null;
    return <div className="sp-section-inner sp-guest-info"><h2>{t.guestinfo}</h2><Flourish/>{info?.transport&&<article><LineIcon kind="transport"/><div><h3>{locale==="id"?"Transportasi":"Transportation"}</h3><p>{info.transport}</p></div></article>}{info?.accommodation&&<article><LineIcon kind="hotel"/><div><h3>{locale==="id"?"Penginapan":"Accommodation"}</h3><p>{info.accommodation}</p></div></article>}{info?.note&&<article><LineIcon/><div><h3>{locale==="id"?"Catatan untuk tamu":"A note for our guests"}</h3><p>{info.note}</p></div></article>}{couple.hashtag&&<article><LineIcon kind="camera"/><div><h3>{locale==="id"?"Abadikan momen":"Capture the moment"}</h3><p>{locale==="id"?"Bagikan kenangan Anda bersama kami.":"Share your memories with us."}</p><strong>{couple.hashtag}</strong></div></article>}</div>;
  }
  if(id==="closing")return <ClosingSection config={sectionConfig} locale={locale} mode={mode}/>;
  return null;
}
export default memo(RenderSection);
