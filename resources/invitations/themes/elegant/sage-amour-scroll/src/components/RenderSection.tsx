import { withSectionPhotos } from '../../../../../_shared/lib/section-photos';
import { memo } from "react";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { agendaItems, calendarUrl, formatDate, instagramUrl, safeUrl } from "../lib/presentation.mjs";
import { Bloom, Flourish, LineIcon } from "./Ornaments";
import Photo from "./Photo";
import CoverSection from "./sections/CoverSection";
import Countdown from "./sections/Countdown";
import GallerySection from "./sections/GallerySection";
import DressCodeSection from "./sections/DressCodeSection";
import GiftSection from "./sections/GiftSection";
import RSVPSection from "./sections/RSVPSection";
import VideoSection from "./sections/VideoSection";
import ClosingSection from "./sections/ClosingSection";

const agendaIcon=(title:string)=>/foto|photo|portrait/i.test(title)?"camera":/musik|music|dance/i.test(title)?"music":/makan|dinner|jamuan|toast/i.test(title)?"dinner":/akad|ceremony|nikah/i.test(title)?"ceremony":"leaf";

function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,navigate}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;navigate:(id:string,open?:boolean)=>void}) {
  const sectionConfig = withSectionPhotos(config, id);
  const t=getCopy(locale),couple=sectionConfig.couple;
  if(id==="cover")return <CoverSection couple={couple} weddingDate={sectionConfig.weddingDate} title={sectionConfig.coverTitle} guest={guest} heroSrc={sectionConfig.gallery[0]?.src} locale={locale} onOpen={()=>navigate("greeting",true)}/>;
  if(id==="greeting")return <div className="sg-section-inner sg-welcome"><Bloom/><h2>{sectionConfig.greeting.heading}</h2><p>{sectionConfig.greeting.text}</p><div className="sg-people">{[couple.bride,couple.groom].map((person,index)=><article key={index}>{safeUrl(person.photo,true)&&<div className="sg-person-photo"><Photo src={person.photo} alt={`${t.photo} ${person.name}`}/></div>}<h3>{person.fullName||person.name}</h3>{person.parents&&<p>{person.parents}</p>}{instagramUrl(person.instagram)&&<a href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer" className="sg-text-link">@{new URL(instagramUrl(person.instagram)).pathname.split("/").filter(Boolean)[0]}</a>}</article>)}</div><Flourish/></div>;
  if(id==="akad"||id==="resepsi") {
    const event=sectionConfig.events[id],calendar=calendarUrl(event,couple),maps=safeUrl(event.mapsUrl);
    return <div className="sg-section-inner sg-event"><LineIcon kind={id==="akad"?"ceremony":"dinner"}/><h2>{id==="akad"?t.akad:t.resepsi}</h2><Flourish/><time dateTime={event.startISO||undefined}>{formatDate(event.startISO,locale)}</time><strong className="sg-event-time">{event.time}</strong><h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}{id==="akad"&&<Countdown date={sectionConfig.weddingDate} locale={locale}/>}<div className="sg-event-links">{calendar&&<a className="sg-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar} ↗</a>}{maps&&<a className="sg-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps} ↗</a>}</div></div>;
  }
  if(id==="extras")return <div className="sg-section-inner sg-agenda"><h2>{t.rundown}</h2><Flourish/>{agendaItems(sectionConfig.rundown).length>0&&<ol>{agendaItems(sectionConfig.rundown).map((item,index)=><li key={index}><span className="sg-agenda-icon"><LineIcon kind={agendaIcon(item.title)}/></span><div>{item.time&&<time>{item.time}</time>}<p>{item.title}</p></div></li>)}</ol>}{sectionConfig.turutMengundang.length>0&&<div className="sg-inviting"><h3>{t.inviting}</h3>{sectionConfig.turutMengundang.map((person,index)=><p key={index}>{person.name}{person.note&&<small>{person.note}</small>}</p>)}</div>}</div>;
  if(id==="lovestory")return <div className="sg-section-inner sg-story"><h2>{t.lovestory}</h2>{sectionConfig.gallery.length>1&&<div className="sg-story-photo"><Photo src={sectionConfig.gallery[1].src} alt={sectionConfig.gallery[1].alt||t.photo}/></div>}{sectionConfig.loveStory.map((chapter,index)=><article key={index}>{chapter.year&&<time>{chapter.year}</time>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></article>)}</div>;
  if(id==="gallery")return <GallerySection photos={sectionConfig.gallery} locale={locale}/>;
  if(id==="dresscode")return <DressCodeSection config={sectionConfig} locale={locale}/>;
  if(id==="gift")return <GiftSection config={sectionConfig} locale={locale} mode={mode}/>;
  if(id==="video")return <VideoSection src={videoUrl} poster={sectionConfig.gallery[0]?.src} locale={locale} mode={mode}/>;
  if(id==="rsvp")return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={sectionConfig.entitlements.customStyle?sectionConfig.rsvpDeadline:""} submitResponse={submitResponse}/>;
  if(id==="guestinfo") {
    const info=sectionConfig.entitlements.customStyle?sectionConfig.guestInfo:null;
    return <div className="sg-section-inner sg-guest-info"><h2>{t.guestinfo}</h2><Flourish/>{info?.transport&&<article><LineIcon kind="transport"/><div><h3>{locale==="id"?"Transportasi":"Transportation"}</h3><p>{info.transport}</p></div></article>}{info?.accommodation&&<article><LineIcon kind="hotel"/><div><h3>{locale==="id"?"Penginapan":"Accommodation"}</h3><p>{info.accommodation}</p></div></article>}{info?.note&&<article><LineIcon/><div><h3>{locale==="id"?"Catatan untuk tamu":"A note for our guests"}</h3><p>{info.note}</p></div></article>}{couple.hashtag&&<article><LineIcon kind="camera"/><div><h3>{locale==="id"?"Abadikan momen":"Capture the moment"}</h3><p>{locale==="id"?"Bagikan kenangan Anda bersama kami.":"Share your memories with us."}</p><strong>{couple.hashtag}</strong></div></article>}</div>;
  }
  if(id==="closing")return <ClosingSection config={sectionConfig} locale={locale} mode={mode}/>;
  return null;
}
export default memo(RenderSection);
