import { withSectionPhotos } from '../../../../../_shared/lib/section-photos';
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { formatDate, instagramUrl, safeUrl } from "../lib/presentation.mjs";
import { Heading } from "./Stationery";
import Photo from "./Photo";
import CoverSection from "./sections/CoverSection";
import CountdownSection from "./sections/CountdownSection";
import GallerySection from "./sections/GallerySection";
import DressCodeSection from "./sections/DressCodeSection";
import GiftSection from "./sections/GiftSection";
import RSVPSection from "./sections/RSVPSection";
import VideoSection from "./sections/VideoSection";
import ClosingSection from "./sections/ClosingSection";

export default function RenderSection({id,config,locale,mode,guest,videoUrl,submitResponse}:{id:string;config:InvitationConfig;locale:Locale;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}) {
  const content=withSectionPhotos(config,id), t=getCopy(locale), couple=content.couple;
  if(id==="cover")return <CoverSection couple={couple} weddingDate={content.weddingDate} title={content.coverTitle} guest={guest} locale={locale}/>;
  if(id==="hero") {
    const Title=config.sections.enabled.cover&&config.sections.order.includes("cover")?"h2":"h1";
    return <div className="mb-slide-content mb-hero mb-cinema"><Title className="mb-signature" data-mb-reveal="cover"><span>{couple.bride.name}</span><span>&amp; {couple.groom.name}</span></Title><p data-mb-reveal="type">{formatDate(content.weddingDate,locale)}</p>{couple.quote&&<blockquote data-mb-reveal="type">{couple.quote}</blockquote>}{couple.hashtag&&<p className="mb-hashtag" data-mb-reveal="type">{couple.hashtag}</p>}</div>;
  }
  if(id==="greeting")return <div className="mb-slide-content mb-greeting"><Heading>{content.greeting.heading}</Heading><p data-mb-reveal="type">{content.greeting.text}</p>{couple.quote&&<blockquote data-mb-reveal="type">{couple.quote}</blockquote>}<p className="mb-script-line" data-mb-reveal="type">{couple.bride.name} &amp; {couple.groom.name}</p></div>;
  if(id==="couple")return <div className="mb-slide-content mb-couple"><Heading>{t.couple}</Heading>{[couple.bride,couple.groom].map((person,index)=><article key={index} className="mb-person"><div className="mb-person-photo" data-mb-reveal="photo"><Photo src={person.photo} alt={`${t.photo} ${person.name}`} fallback={person.name.slice(0,1)}/></div><div className="mb-person-details"><h3 data-mb-reveal="type">{person.fullName||person.name}</h3><p data-mb-reveal="type">{person.parents}</p>{instagramUrl(person.instagram)&&<a className="mb-text-button" href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer">@{new URL(instagramUrl(person.instagram)).pathname.split("/").filter(Boolean)[0]}</a>}</div></article>)}</div>;
  if(id==="countdown")return <CountdownSection config={content} locale={locale}/>;
  if(id==="akad"||id==="resepsi") {
    const event=content.events[id], maps=safeUrl(event.mapsUrl), photo=content.gallery[0];
    return <div className="mb-slide-content mb-event">{photo&&<div className="mb-event-photo" data-mb-reveal="photo"><Photo src={photo.src} alt={photo.alt}/></div>}<div className="mb-event-details"><Heading>{id==="akad"?t.akad:t.resepsi}</Heading><p className="mb-event-date" data-mb-reveal="type">{formatDate(event.startISO,locale)}</p><p className="mb-event-time" data-mb-reveal="type">{event.time}</p><h3 data-mb-reveal="type">{event.venue}</h3>{event.address&&<p data-mb-reveal="type">{event.address}</p>}{maps&&<a className="mb-button" href={maps} target="_blank" rel="noopener noreferrer">{t.maps} ↗</a>}</div></div>;
  }
  if(id==="gallery")return <GallerySection photos={content.gallery} locale={locale}/>;
  if(id==="lovestory")return <div className="mb-slide-content mb-story"><Heading>{t.lovestory}</Heading>{content.loveStory.map((chapter,index)=><article key={index}>{safeUrl(chapter.image,true)&&<div className="mb-story-photo" data-mb-reveal="chapter"><Photo src={chapter.image} alt={chapter.chapter}/></div>}<div className="mb-story-copy" data-mb-reveal="type">{chapter.year&&<p className="mb-story-year">{chapter.year}</p>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div></article>)}</div>;
  if(id==="dresscode")return <DressCodeSection config={content} locale={locale}/>;
  if(id==="gift")return <GiftSection config={content} locale={locale} mode={mode}/>;
  if(id==="rsvp")return <RSVPSection locale={locale} mode={mode} guest={guest} submitResponse={submitResponse}/>;
  if(id==="video")return <VideoSection src={videoUrl} poster={content.gallery[0]?.src} locale={locale} mode={mode}/>;
  if(id==="extras")return <div className="mb-slide-content mb-extras"><Heading>{t.extras}</Heading>{(["akad","resepsi"] as const).map(group=>content.rundown[group].length>0&&<section className="mb-rundown-group" data-mb-reveal="type" key={group}><h3>{t[group]}</h3><ol className="mb-itinerary">{content.rundown[group].map((item,index)=><li key={index}>{item.time&&<time>{item.time}</time>}<span>{item.title}</span></li>)}</ol></section>)}{content.turutMengundang.length>0&&<div className="mb-inviting" data-mb-reveal="type"><h3>{t.inviting}</h3>{content.turutMengundang.map((person,index)=><p key={index}>{person.name}{person.note&&<small>{person.note}</small>}</p>)}</div>}</div>;
  if(id==="closing")return <ClosingSection config={content} locale={locale} mode={mode}/>;
  return null;
}
