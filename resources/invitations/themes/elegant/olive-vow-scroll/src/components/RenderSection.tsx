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
  if(id==="cover")return <CoverSection couple={couple} weddingDate={sectionConfig.weddingDate} title={sectionConfig.coverTitle} guest={guest} heroSrc={sectionConfig.gallery[0]?.src} music={sectionConfig.music} locale={locale} onOpen={()=>navigate("greeting",true)}/>;
  if(id==="greeting")return <div className="ov-section-inner ov-welcome"><Bloom/><h2 data-ol-reveal="type">{sectionConfig.greeting.heading}</h2><p data-ol-reveal="type">{sectionConfig.greeting.text}</p><div className="ov-people">{[couple.bride,couple.groom].map((person,index)=><article key={index}>{safeUrl(person.photo,true)&&<div className="ov-person-photo" data-ol-reveal="photo"><Photo src={person.photo} alt={`${t.photo} ${person.name}`}/></div>}<h3 data-ol-reveal="type">{person.fullName||person.name}</h3>{person.parents&&<p data-ol-reveal="type">{person.parents}</p>}{instagramUrl(person.instagram)&&<a href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer" className="ov-text-link">@{new URL(instagramUrl(person.instagram)).pathname.split("/").filter(Boolean)[0]}</a>}</article>)}</div><Flourish/></div>;
  if(id==="akad"||id==="resepsi") {
    const event=sectionConfig.events[id],calendar=calendarUrl(event,couple);
    return <div className="ov-section-inner ov-event"><LineIcon kind={id==="akad"?"ceremony":"dinner"}/><h2 data-ol-reveal="type">{id==="akad"?t.akad:t.resepsi}</h2><Flourish/><time data-ol-reveal="type" dateTime={event.startISO||undefined}>{formatDate(event.startISO,locale)}</time><strong className="ov-event-time" data-ol-reveal="type">{event.time}</strong><h3 data-ol-reveal="type">{event.venue}</h3>{event.address&&<p data-ol-reveal="type">{event.address}</p>}{id==="akad"&&<Countdown date={sectionConfig.weddingDate} locale={locale}/>}<div className="ov-event-links">{calendar&&<a className="ov-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar} ↗</a>}{sectionConfig.sections.enabled.location&&<a className="ov-text-link" href="#ov-location" onClick={event=>{event.preventDefault();navigate("location");}}>{t.location} ↓</a>}</div></div>;
  }
  if(id==="extras")return <div className="ov-section-inner ov-agenda"><h2 data-ol-reveal="type">{t.rundown}</h2><Flourish/>{agendaItems(sectionConfig.rundown).length>0&&<ol>{agendaItems(sectionConfig.rundown).map((item,index)=><li key={index}><span className="ov-agenda-icon"><LineIcon kind={agendaIcon(item.title)}/></span><div>{item.time&&<time data-ol-reveal="type">{item.time}</time>}<p data-ol-reveal="type">{item.title}</p></div></li>)}</ol>}{sectionConfig.turutMengundang.length>0&&<div className="ov-inviting"><h3 data-ol-reveal="type">{t.inviting}</h3>{sectionConfig.turutMengundang.map((person,index)=><p key={index} data-ol-reveal="type">{person.name}{person.note&&<small>{person.note}</small>}</p>)}</div>}</div>;
  if(id==="location") {
    const event=sectionConfig.events.akad,maps=safeUrl(event.mapsUrl);
    return <div className="ov-section-inner ov-location"><Bloom/><h2 data-ol-reveal="type">{t.location}</h2><h3 data-ol-reveal="type">{event.venue}</h3>{event.address&&<p data-ol-reveal="type">{event.address}</p>}{maps&&<a className="ov-button ov-button-outline" href={maps} target="_blank" rel="noopener noreferrer">{t.maps} ↗</a>}</div>;
  }
  if(id==="lovestory")return <div className="ov-section-inner ov-story"><h2 data-ol-reveal="type">{t.lovestory}</h2>{sectionConfig.gallery.length>1&&<div className="ov-story-photo" data-ol-reveal="chapter"><Photo src={sectionConfig.gallery[1].src} alt={sectionConfig.gallery[1].alt||t.photo}/></div>}{sectionConfig.loveStory.map((chapter,index)=><article key={index}>{chapter.year&&<time data-ol-reveal="type">{chapter.year}</time>}<h3 data-ol-reveal="type">{chapter.chapter}</h3><p data-ol-reveal="type">{chapter.description}</p></article>)}</div>;
  if(id==="gallery")return <GallerySection photos={sectionConfig.gallery} locale={locale}/>;
  if(id==="dresscode")return <DressCodeSection config={sectionConfig} locale={locale}/>;
  if(id==="gift")return <GiftSection config={sectionConfig} locale={locale} mode={mode}/>;
  if(id==="video")return <VideoSection src={videoUrl} poster={sectionConfig.gallery[0]?.src} locale={locale} mode={mode}/>;
  if(id==="rsvp")return <RSVPSection locale={locale} mode={mode} guest={guest} deadline={sectionConfig.entitlements.customStyle?sectionConfig.rsvpDeadline:""} submitResponse={submitResponse}/>;
  if(id==="guestinfo") {
    const info=sectionConfig.entitlements.customStyle?sectionConfig.guestInfo:null;
    return <div className="ov-section-inner ov-guest-info"><h2 data-ol-reveal="type">{t.guestinfo}</h2><Flourish/>{info?.transport&&<article><LineIcon kind="transport"/><div><h3 data-ol-reveal="type">{locale==="id"?"Transportasi":"Transportation"}</h3><p data-ol-reveal="type">{info.transport}</p></div></article>}{info?.accommodation&&<article><LineIcon kind="hotel"/><div><h3 data-ol-reveal="type">{locale==="id"?"Penginapan":"Accommodation"}</h3><p data-ol-reveal="type">{info.accommodation}</p></div></article>}{couple.hashtag&&<article><LineIcon kind="camera"/><div><h3 data-ol-reveal="type">{locale==="id"?"Abadikan momen":"Capture the moment"}</h3><p data-ol-reveal="type">{locale==="id"?"Bagikan kenangan Anda bersama kami.":"Share your memories with us."}</p><strong data-ol-reveal="type">{couple.hashtag}</strong></div></article>}{couple.quote&&<blockquote className="ov-guest-caption"><p data-ol-reveal="type">{couple.quote}</p></blockquote>}</div>;
  }
  if(id==="closing")return <ClosingSection config={sectionConfig} locale={locale} mode={mode}/>;
  return null;
}
export default memo(RenderSection);
