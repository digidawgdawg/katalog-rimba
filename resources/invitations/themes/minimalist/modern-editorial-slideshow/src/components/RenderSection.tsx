import RimbaLogo from "../../../../../_shared/components/RimbaLogo";
import { withSectionPhotos } from '../../../../../_shared/lib/section-photos';
import { useState } from "react";
import type { InvitationConfig, Locale, RendererMode, ResponseData } from "../lib/config-types";
import { copy, instagramUrl, safeUrl } from "../lib/presentation.mjs";
import { Botanical, Paper, Seal, SectionHeading } from "./Stationery";
import Photo from "./Photo";
import CoverSection from "./sections/CoverSection";
import EventSection from "./sections/EventSection";
import GallerySection from "./sections/GallerySection";
import RSVPSection from "./sections/RSVPSection";
import VideoSection from "./sections/VideoSection";

function GiftSection({ config, locale }: { config: InvitationConfig; locale: Locale }) {
  const t = copy[locale];
  const [feedback, setFeedback] = useState("");
  async function copyNumber(number: string) {
    try { await navigator.clipboard.writeText(number); setFeedback(t.copied); } catch { setFeedback(t.copyFailed); }
  }
  return <div className="editorial-content gift-content"><Seal initials="R"/><SectionHeading label={t.gift} title={t.giftHeading}/><p>{t.giftText}</p>{config.bankAccounts.length ? config.bankAccounts.map((account, index) => <Paper key={index} className="gift-account"><p className="editorial-label">{account.bank}</p><strong className="account-number">{account.number}</strong><p>{account.name}</p><button type="button" className="editorial-button" onClick={() => copyNumber(account.number)}>{t.copy}</button></Paper>) : <p>{t.giftEmpty}</p>}<p role="status">{feedback}</p></div>;
}

export default function RenderSection({ id, config, locale, mode, guest, videoUrl, submitResponse }: { id: string; config: InvitationConfig; locale: Locale; mode: RendererMode; guest: string; videoUrl?: string | null; submitResponse: (data: ResponseData) => Promise<void> }) {
  const sectionConfig = withSectionPhotos(config, id);
  const t = copy[locale];
  const { couple } = sectionConfig;
  if (id === "cover") return <CoverSection couple={couple} weddingDate={sectionConfig.weddingDate} title={sectionConfig.coverTitle} guest={guest} locale={locale}/>;
  if (id === "akad" || id === "resepsi") return <EventSection event={sectionConfig.events[id]} couple={couple} locale={locale} reception={id === "resepsi"}/>;
  if (id === "gallery") return <GallerySection photos={sectionConfig.gallery} locale={locale}/>;
  if (id === "rsvp") return <RSVPSection locale={locale} mode={mode} guest={guest} submitResponse={submitResponse}/>;
  if (id === "gift") return <GiftSection config={sectionConfig} locale={locale}/>;
  if (id === "greeting") return <div className="editorial-content greeting-content"><Botanical/><SectionHeading label={t.greeting} title={sectionConfig.greeting.heading}/><p className="editorial-body">{sectionConfig.greeting.text}</p><p className="editorial-signature">{couple.bride.name} & {couple.groom.name}</p>{couple.quote && <blockquote>{couple.quote}</blockquote>}</div>;
  if (id === "couple") return <div className="editorial-content couple-content"><SectionHeading label={t.couple} title={locale === "en" ? "Two hearts. One story." : "Dua hati. Satu cerita."}/><div className="couple-portraits">{[couple.bride, couple.groom].map((person, index) => <article className="person" key={index}><div className="portrait-print">{safeUrl(person.photo, true) ? <Photo src={person.photo} alt={`${t.portrait} ${person.name}`} fallback={person.name.slice(0, 1)}/> : <span className="portrait-monogram" aria-label={`${t.portrait} ${person.name}`}>{person.name.slice(0, 1)}</span>}</div><h2>{person.fullName || person.name}</h2>{person.parents && <p>{person.parents}</p>}{instagramUrl(person.instagram) && <a className="editorial-text-link" href={instagramUrl(person.instagram)} target="_blank" rel="noopener noreferrer">@{new URL(instagramUrl(person.instagram)).pathname.split("/").filter(Boolean)[0]}</a>}</article>)}</div></div>;
  if (id === "lovestory") return <div className="editorial-content story-content"><SectionHeading label={t.lovestory} title={locale === "en" ? "How we found our way." : "Jalan yang mempertemukan."}/>{sectionConfig.loveStory.length ? sectionConfig.loveStory.map((story, index) => <article className="story-chapter" key={index}>{safeUrl(story.image, true) && <figure className="story-print"><Photo src={story.image} alt={story.chapter}/></figure>}<p className="editorial-label">{story.year}</p><h2>{story.chapter}</h2><p>{story.description}</p></article>) : <p>{t.storyEmpty}</p>}</div>;
  if (id === "dresscode") return <div className="editorial-content dresscode-content"><SectionHeading label={t.dresscode} title={locale === "en" ? "Come as your lovely self." : "Hadir dengan warna indahmu."}/><Paper><Botanical/><h2>{sectionConfig.dressCode.theme || t.dresscode}</h2><p>{sectionConfig.dressCode.description}</p><div className="dresscode-swatches">{sectionConfig.dressCode.colors.filter(color => /^#[a-f\d]{6}$/i.test(color.hex)).map(color => <figure key={color.hex}><span style={{ backgroundColor: color.hex }}/><figcaption>{color.name}</figcaption></figure>)}</div>{sectionConfig.dressCode.avoid.length > 0 && <p>{sectionConfig.dressCode.avoid.join(", ")}</p>}</Paper></div>;
  if (id === "video") return <VideoSection src={videoUrl} locale={locale}/>;
  if (id === "wishes") return <div className="editorial-content wishes-content"><Botanical/><SectionHeading label={t.wishes} title={t.wishesHeading}/><p>{t.wishesText}</p><a href="#slide=rsvp" className="editorial-button">{t.writeWish} ↗</a></div>;
  if (id === "extras") return <div className="editorial-content extras-content"><SectionHeading label={t.extras} title={locale === "en" ? "In the company of love." : "Bersama yang terkasih."}/>{[...sectionConfig.rundown.akad, ...sectionConfig.rundown.resepsi].length > 0 && <Paper><h2>{t.rundown}</h2><ol className="editorial-itinerary">{[...sectionConfig.rundown.akad, ...sectionConfig.rundown.resepsi].map((item, index) => <li key={index}>{item.time && <time>{item.time}</time>}<span>{item.title}</span></li>)}</ol></Paper>}{sectionConfig.turutMengundang.length > 0 && <div className="inviting-families"><h2>{t.inviting}</h2>{sectionConfig.turutMengundang.map((family, index) => <p key={index}>{family.name}{family.note && <small>{family.note}</small>}</p>)}</div>}</div>;
  if (id === "closing") return <div className="editorial-content closing-content"><Seal initials={`${couple.bride.name.slice(0, 1)}${couple.groom.name.slice(0, 1)}`}/><SectionHeading label={t.closing} title={sectionConfig.closing.heading}/><p>{sectionConfig.closing.text}</p><p className="editorial-signature">{couple.bride.name} & {couple.groom.name}</p>{sectionConfig.closing.source && <p className="closing-source">{sectionConfig.closing.source}</p>}<footer className="editorial-brand-footer" aria-label="Rimba Digital"><RimbaLogo/></footer></div>;
  return null;
}
