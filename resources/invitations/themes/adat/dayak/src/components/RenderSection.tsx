import { memo, useState } from "react";
import { withSectionPhotos } from "../../../../../_shared/lib/section-photos";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { calendarUrl, formatDate, instagramUrl, safeUrl } from "../lib/presentation.mjs";
import { Art, BetangLandscape, SceneEdges, SectionHeading } from "./Ornaments";
import Photo from "./Photo";
import CoverSection from "./sections/CoverSection";
import Countdown from "./sections/Countdown";
import GallerySection from "./sections/GallerySection";
import GiftSection from "./sections/GiftSection";
import RSVPSection from "./sections/RSVPSection";
import VideoSection from "./sections/VideoSection";
import DressCodeSection from "./sections/DressCodeSection";
import RundownSection from "./sections/RundownSection";
import {CarvedCorners,Hornbill} from "./DayakCraft";

type Props={id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>;onOpen:()=>void};

function Closing({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}){
  const t=getCopy(locale),[feedback,setFeedback]=useState(""),url=safeUrl(config.shareUrl);
  async function share(){if(!url||mode==="private")return;try{if(navigator.share)await navigator.share({title:config.coverTitle,url});else{await navigator.clipboard.writeText(url);setFeedback(t.shareCopied);}}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setFeedback(t.shareFailed);}}
  return <section className="dy-section dy-closing"><Art file="dayak-riverside.webp" className="dy-closing-scenery"/><SceneEdges/><SectionHeading>{config.closing.heading}</SectionHeading><p data-dy-reveal="copy">{config.closing.text}</p><p className="dy-closing-names" data-dy-reveal="heading">{config.couple.groom.name}<span>&amp; {config.couple.bride.name}</span></p>{config.closing.source&&<p>{config.closing.source}</p>}<button className="dy-button" type="button" onClick={share} disabled={!url||mode==="private"}>{t.share}</button>{(!url||mode==="private")&&<p className="dy-form-note">{t.sharePreview}</p>}<p className="dy-feedback" role="status">{feedback}</p><Art file="dayak-crown.webp" className="dy-closing-crown"/><BetangLandscape/></section>;
}

function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse,onOpen}:Props){
  const section=withSectionPhotos(config,id),t=getCopy(locale),couple=section.couple;
  if(id==="cover")return <CoverSection couple={couple} weddingDate={section.weddingDate} title={section.coverTitle} guest={guest} heroSrc={section.gallery[0]?.src} locale={locale} onOpen={onOpen}/>;
  if(id==="greeting")return <section className="dy-section dy-greeting"><SceneEdges/><SectionHeading>{section.greeting.heading}</SectionHeading><div className="dy-invitation-letter" data-dy-reveal="copy"><CarvedCorners/><div className="dy-letter-initials" aria-hidden="true">{couple.groom.name.slice(0,1)}<i>&amp;</i>{couple.bride.name.slice(0,1)}</div><p>{section.greeting.text}</p><p className="dy-letter-signature">{couple.groom.name} &amp; {couple.bride.name}</p></div>{couple.quote&&<blockquote data-dy-reveal="copy">{couple.quote}</blockquote>}<BetangLandscape/></section>;
  if(id==="couple")return <section className="dy-section dy-couple"><SceneEdges/><SectionHeading>{t.couple}</SectionHeading><div className="dy-people">{[couple.groom,couple.bride].map((person,index)=><article key={index}>{index>0&&<Art file="dayak-crown.webp" className="dy-person-divider"/>}<div className="dy-person-frame" data-dy-reveal="photo"><div className="dy-person-photo"><Photo src={person.photo} alt={t.photo+" "+person.name} fallback={person.name.trim().slice(0,1)}/></div><CarvedCorners/><Art file="dayak-portrait-spray-v2.webp" className="dy-person-carving"/></div><div className="dy-person-copy" data-dy-reveal="copy"><p className="dy-eyebrow">{locale==="id"?(index===0?"Mempelai pria":"Mempelai wanita"):(index===0?"The groom":"The bride")}</p><h3>{person.fullName||person.name}</h3>{person.parents&&<p>{person.parents}</p>}{instagramUrl(person.instagram)&&<a className="dy-text-link" href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer">@{new URL(instagramUrl(person.instagram)).pathname.split("/").filter(Boolean)[0]}</a>}</div></article>)}</div></section>;
  if(id==="lovestory")return <section className="dy-section dy-story"><SceneEdges/><SectionHeading>{t.lovestory}</SectionHeading><ol className="dy-story-list">{section.loveStory.map((chapter,index)=><li key={index} data-chapter={index+1}>{safeUrl(chapter.image,true)&&<div className="dy-story-photo" data-dy-reveal="photo"><Photo src={chapter.image} alt={chapter.chapter}/><CarvedCorners/></div>}<div className="dy-story-copy" data-dy-reveal="copy"><span className="dy-chapter-number" aria-hidden="true">{String(index+1).padStart(2,"0")}</span>{chapter.year&&<time>{chapter.year}</time>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div></li>)}</ol></section>;
  if(id==="akad"||id==="resepsi"){
    const event=section.events[id],maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,couple);
    return <section className="dy-section dy-event"><SceneEdges/><div className="dy-event-panel"><CarvedCorners/><SectionHeading>{event.title||(id==="akad"?t.akad:t.resepsi)}</SectionHeading><time dateTime={event.startISO||undefined} data-dy-reveal="copy">{formatDate(event.startISO,locale)}</time><p className="dy-event-time" data-dy-reveal="copy">{event.time}</p><div className="dy-event-place" data-dy-reveal="copy"><h3>{event.venue}</h3>{event.address&&<p>{event.address}</p>}</div>{id==="akad"&&<Countdown date={section.weddingDate} locale={locale}/>}<div className="dy-event-actions" data-dy-reveal="copy">{maps&&<a className="dy-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps}</a>}{calendar&&<a className="dy-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar}</a>}</div></div></section>;
  }
  if(id==="dresscode")return <DressCodeSection config={section} locale={locale}/>;
  if(id==="gallery")return <GallerySection photos={section.gallery} locale={locale}/>;
  if(id==="video")return <VideoSection src={videoUrl} poster={section.gallery[0]?.src} locale={locale} mode={mode}/>;
  if(id==="rsvp")return <RSVPSection locale={locale} mode={mode} guest={guest} submitResponse={submitResponse}/>;
  if(id==="gift")return <GiftSection config={section} locale={locale} mode={mode}/>;
  if(id==="rundown")return <RundownSection config={section} locale={locale}/>;
  if(id==="turut")return <section className="dy-section dy-inviting"><SceneEdges/><SectionHeading>{t.inviting}</SectionHeading><div className="dy-family-panel"><CarvedCorners/><ul>{section.turutMengundang.map((family,index)=><li key={index} data-dy-reveal="item"><h3>{family.name}</h3>{family.note&&<p>{family.note}</p>}</li>)}</ul></div><Hornbill className="dy-family-bird"/></section>;
  if(id==="closing")return <Closing config={section} locale={locale} mode={mode}/>;
  return null;
}
export default memo(RenderSection);
