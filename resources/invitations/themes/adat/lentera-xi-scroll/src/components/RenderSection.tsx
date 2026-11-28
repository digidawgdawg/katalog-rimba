import { withSectionPhotos } from '../../../../../_shared/lib/section-photos';
import { memo } from "react";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { agendaItems, calendarUrl, formatDate, instagramUrl, safeUrl } from "../lib/presentation.mjs";
import { Bloom, Flourish, LineIcon, Seal, SectionHeading } from "./Ornaments";
import Photo from "./Photo";
import CoverSection from "./sections/CoverSection";
import Countdown from "./sections/Countdown";
import GallerySection from "./sections/GallerySection";
import LoveStorySection from "./sections/LoveStorySection";
import DressCodeSection from "./sections/DressCodeSection";
import GiftSection from "./sections/GiftSection";
import RSVPSection from "./sections/RSVPSection";
import VideoSection from "./sections/VideoSection";
import ClosingSection from "./sections/ClosingSection";
import RundownSection from "./sections/RundownSection";


function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,navigate}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;navigate:(id:string,open?:boolean)=>void}) {
  const sectionConfig = withSectionPhotos(config, id);
  const t=getCopy(locale),couple=sectionConfig.couple;
  if(id==="cover")return <CoverSection couple={couple} weddingDate={sectionConfig.weddingDate} title={sectionConfig.coverTitle} guest={guest} heroSrc={sectionConfig.gallery[0]?.src} locale={locale} onOpen={()=>navigate("greeting",true)}/>;
  if(id==="greeting")return <div className="lx-section-inner lx-welcome"><Seal/><h2>{sectionConfig.greeting.heading}</h2><p>{sectionConfig.greeting.text}</p>{couple.quote&&<blockquote className="lx-couple-quote">{couple.quote}</blockquote>}<div className="lx-people">{[couple.bride,couple.groom].map((person,index)=><article key={index}>{safeUrl(person.photo,true)&&<div className="lx-person-photo"><Photo src={person.photo} alt={`${t.photo} ${person.name}`}/></div>}<h3>{person.fullName||person.name}</h3>{person.parents&&<p>{person.parents}</p>}{instagramUrl(person.instagram)&&<a href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer" className="lx-text-link">@{new URL(instagramUrl(person.instagram)).pathname.split("/").filter(Boolean)[0]}</a>}</article>)}</div><Flourish/></div>;
  if(id==="akad"||id==="resepsi") {
    const event=sectionConfig.events[id],calendar=calendarUrl(event,couple),maps=safeUrl(event.mapsUrl);
    return <div className="lx-section-inner lx-event"><SectionHeading title={event.title||(id==="akad"?t.akad:t.resepsi)}/><div className="lx-event-date"><time dateTime={event.startISO||undefined}>{formatDate(event.startISO,locale)}</time><strong className="lx-event-time">{event.time}</strong></div><div className="lx-venue-card"><LineIcon kind={id==="akad"?"ceremony":"dinner"}/><p className="lx-venue-label">{locale==="id"?"Lokasi perayaan":"Celebration venue"}</p><h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}{maps&&<a className="lx-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps} ↗</a>}</div>{id==="akad"&&<Countdown date={sectionConfig.weddingDate} locale={locale}/>}<div className="lx-event-links">{calendar&&<a className="lx-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar} ↗</a>}</div></div>;
  }
  if(id==="extras")return <RundownSection config={sectionConfig} locale={locale}/>;
  if(id==="lovestory")return <LoveStorySection chapters={sectionConfig.loveStory} locale={locale}/>;
  if(id==="gallery")return <GallerySection photos={sectionConfig.gallery} locale={locale}/>;
  if(id==="dresscode")return <DressCodeSection config={sectionConfig} locale={locale}/>;
  if(id==="gift")return <GiftSection config={sectionConfig} locale={locale} mode={mode}/>;
  if(id==="video")return <VideoSection src={videoUrl} poster={sectionConfig.gallery[0]?.src} locale={locale} mode={mode}/>;
  if(id==="rsvp")return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={sectionConfig.entitlements.customStyle?sectionConfig.rsvpDeadline:""} submitResponse={submitResponse}/>;
  if(id==="guestinfo") {
    const info=sectionConfig.entitlements.customStyle?sectionConfig.guestInfo:null;
    return <div className="lx-section-inner lx-guest-info"><h2>{t.guestinfo}</h2><Flourish/>{info?.transport&&<article><LineIcon kind="transport"/><div><h3>{locale==="id"?"Transportasi":"Transportation"}</h3><p>{info.transport}</p></div></article>}{info?.accommodation&&<article><LineIcon kind="hotel"/><div><h3>{locale==="id"?"Penginapan":"Accommodation"}</h3><p>{info.accommodation}</p></div></article>}{info?.note&&<article><LineIcon/><div><h3>{locale==="id"?"Catatan untuk tamu":"A note for our guests"}</h3><p>{info.note}</p></div></article>}{couple.hashtag&&<article><LineIcon kind="camera"/><div><h3>{locale==="id"?"Abadikan momen":"Capture the moment"}</h3><p>{locale==="id"?"Bagikan kenangan Anda bersama kami.":"Share your memories with us."}</p><strong>{couple.hashtag}</strong></div></article>}</div>;
  }
  if(id==="closing")return <ClosingSection config={sectionConfig} locale={locale} mode={mode}/>;
  return null;
}
export default memo(RenderSection);
