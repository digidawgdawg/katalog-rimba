import { withSectionPhotos } from '../../../../../_shared/lib/section-photos';
import { memo } from "react";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { agendaItems, calendarUrl, formatDate, instagramUrl, safeUrl } from "../lib/presentation.mjs";
import { Bloom, Flourish } from "./Ornaments";
import VenueArtwork from "./VenueArtwork";
import Photo from "./Photo";
import CoverSection from "./sections/CoverSection";
import Countdown from "./sections/Countdown";
import GallerySection from "./sections/GallerySection";
import DressCodeSection from "./sections/DressCodeSection";
import GiftSection from "./sections/GiftSection";
import RSVPSection from "./sections/RSVPSection";
import VideoSection from "./sections/VideoSection";
import ClosingSection from "./sections/ClosingSection";

function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,navigate}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;navigate:(id:string,open?:boolean)=>void}){
  const sectionConfig = withSectionPhotos(config, id);
  const t=getCopy(locale),couple=sectionConfig.couple;
  if(id==="cover")return <CoverSection couple={couple} weddingDate={sectionConfig.weddingDate} title={sectionConfig.coverTitle} guest={guest} locale={locale} onOpen={()=>navigate("greeting",true)}/>;
  if(id==="greeting")return <div className="iv-section-inner iv-welcome"><h2 data-ib-reveal="type">{sectionConfig.greeting.heading}</h2><p data-ib-reveal="type">{sectionConfig.greeting.text}</p><div className="iv-people">{[couple.bride,couple.groom].map((person,index)=><article key={index}>{safeUrl(person.photo,true)&&<div className="iv-person-photo" data-ib-reveal="photo"><Photo src={person.photo} alt={`${t.photo} ${person.name}`}/></div>}<h3 data-ib-reveal="type">{person.fullName||person.name}</h3>{person.parents&&<p data-ib-reveal="type">{person.parents}</p>}{instagramUrl(person.instagram)&&<a href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer" className="iv-text-link">@{new URL(instagramUrl(person.instagram)).pathname.split("/").filter(Boolean)[0]}</a>}</article>)}</div><Bloom/></div>;
  if(id==="akad"||id==="resepsi"){
    const event=sectionConfig.events[id],calendar=calendarUrl(event,couple);
    return <div className="iv-section-inner iv-event"><h2 data-ib-reveal="type">{id==="akad"?t.akad:t.resepsi}</h2><Flourish/><div className="iv-event-data"><div><span>{t.countdown}</span><strong data-ib-reveal="type">{formatDate(event.startISO,locale)}</strong></div><div><strong data-ib-reveal="type">{event.time}</strong><p data-ib-reveal="type">{event.venue}</p></div></div>{id==="akad"&&<Countdown date={sectionConfig.weddingDate} locale={locale}/>}<div className="iv-event-links">{calendar&&<a className="iv-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar} ↗</a>}<a className="iv-text-link" href="#iv-location" onClick={event=>{event.preventDefault();navigate("location");}}>{t.location} ↓</a></div></div>;
  }
  if(id==="extras")return <div className="iv-section-inner iv-agenda"><h2 data-ib-reveal="type">{t.rundown}</h2><Flourish/>{agendaItems(sectionConfig.rundown).length>0&&<ol>{agendaItems(sectionConfig.rundown).map((item,index)=><li key={index}><Bloom/><div>{item.time&&<time data-ib-reveal="type">{item.time}</time>}<p data-ib-reveal="type">{item.title}</p></div></li>)}</ol>}{sectionConfig.turutMengundang.length>0&&<div className="iv-inviting"><h3 data-ib-reveal="type">{t.inviting}</h3>{sectionConfig.turutMengundang.map((person,index)=><p key={index} data-ib-reveal="type">{person.name}{person.note&&<small>{person.note}</small>}</p>)}</div>}</div>;
  if(id==="location"){
    const event=sectionConfig.events.akad,maps=safeUrl(event.mapsUrl);
    const venuePhoto=sectionConfig.gallery!==config.gallery?sectionConfig.gallery[0]:undefined;
    return <div className="iv-section-inner iv-location"><h2 data-ib-reveal="type">{t.location}</h2><VenueArtwork photo={venuePhoto} venue={event.venue} locale={locale}/><div className="iv-venue-details"><h3 data-ib-reveal="type">{event.venue}</h3>{event.address&&<p data-ib-reveal="type">{event.address}</p>}{maps&&<a className="iv-button iv-button-outline" href={maps} target="_blank" rel="noopener noreferrer">{t.maps} ↗</a>}</div></div>;
  }
  if(id==="lovestory")return <div className="iv-section-inner iv-story"><h2 data-ib-reveal="type">{t.lovestory}</h2>{sectionConfig.gallery.length>0&&<div className="iv-story-prints" data-ib-reveal="chapter">{sectionConfig.gallery.slice(0,3).map((photo,index)=><Photo key={index} src={photo.src} alt={photo.alt||t.photo}/>)}</div>}{sectionConfig.loveStory.map((chapter,index)=><article key={index}>{chapter.year&&<time data-ib-reveal="type">{chapter.year}</time>}<h3 data-ib-reveal="type">{chapter.chapter}</h3><p data-ib-reveal="type">{chapter.description}</p></article>)}{couple.quote&&<blockquote data-ib-reveal="type">{couple.quote}</blockquote>}<p className="iv-signature" data-ib-reveal="type">{couple.bride.name} & {couple.groom.name}</p></div>;
  if(id==="gallery")return <GallerySection photos={sectionConfig.gallery} locale={locale}/>;
  if(id==="dresscode")return <DressCodeSection config={sectionConfig} locale={locale}/>;
  if(id==="gift")return <GiftSection config={sectionConfig} locale={locale} mode={mode}/>;
  if(id==="video")return <VideoSection src={videoUrl} poster={sectionConfig.gallery[0]?.src} locale={locale} mode={mode}/>;
  if(id==="rsvp")return <RSVPSection locale={locale} mode={mode} guest={guest} submitResponse={submitResponse}/>;
  if(id==="closing")return <ClosingSection config={sectionConfig} locale={locale} mode={mode}/>;
  return null;
}
export default memo(RenderSection);
