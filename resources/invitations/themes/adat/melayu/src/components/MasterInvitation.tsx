import { useState, type CSSProperties } from "react";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import SectionScrollEngine from "../../../../../_shared/components/SectionScrollEngine";
import AudioProvider from "../../../../../_shared/components/InvitationAudio";
import GallerySection from "./sections/GallerySection";
import ElegantBrandFooter from "../../../../../_shared/components/ElegantBrandFooter";
import { safeUrl, appearanceVariables, accentInk } from "../../../../../_shared/lib/invitation-presentation.mjs";
import { withSectionPhotos } from "../../../../../_shared/lib/section-photos";
import RSVPSection from "../../../../minimalist/minimalis-burgundy/src/components/sections/RSVPSection";
import VideoSection from "./sections/VideoSection";
import type { InvitationConfig, Mode, ResponseData } from "../lib/config-types";
import manifest from "../../template.manifest.json";
import CoverSection from "./sections/CoverSection";
import GardenParticles from "./GardenParticles";
import { useMelayuMotion } from "../lib/useMelayuMotion";
import { Ornament, Section } from "./Decor";
import CoupleSection from "./sections/CoupleSection";
import StorySection from "./sections/StorySection";
import { EventSection, DressCodeSection, RundownSection, FamiliesSection } from "./sections/CelebrationSections";

function Gifts({config,en}:{config:InvitationConfig;en:boolean}){
  const [message,setMessage]=useState("");
  async function copy(value:string){try{await navigator.clipboard.writeText(value);setMessage(en?"Account number copied":"Nomor rekening disalin");}catch{setMessage(en?"Please copy the account number manually":"Silakan salin nomor rekening secara manual");}}
  return <>
    <span className="ml-gift-ornament" data-ml-reveal="ornament" aria-hidden="true"><Ornament name="melayu-tepak-sirih-v6"/></span>
    <p className="ml-prose" data-ml-reveal="copy">{en?"Your presence and blessings mean the most to us.":"Kehadiran dan doa restu Anda adalah hadiah terindah bagi kami."}</p>
    <div className="ml-accounts">{config.bankAccounts.map((account,index)=><article className="ml-account" key={index}>
      <span className="ml-eyebrow" data-ml-reveal="copy">{account.bank}</span><strong data-ml-reveal="copy">{account.number}</strong><p data-ml-reveal="copy">{account.name}</p>
      {account.number&&<button type="button" className="ml-button" onClick={()=>void copy(account.number)}>{en?"Copy account number":"Salin nomor rekening"}</button>}
    </article>)}</div>
    <p role="status" className="ml-feedback">{message}</p>
    {config.entitlements.shipping&&config.giftShipping&&<address className="ml-shipping"><h3 data-ml-reveal="heading">{en?"Send a gift":"Kirim hadiah"}</h3><strong data-ml-reveal="copy">{config.giftShipping.recipient}</strong><p data-ml-reveal="copy">{config.giftShipping.address}</p>{config.giftShipping.notes&&<p data-ml-reveal="copy">{config.giftShipping.notes}</p>}</address>}
  </>;
}

export function RenderSection({id,config,mode,guest,videoUrl,submitResponse}:{id:string;config:InvitationConfig;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const c=withSectionPhotos(config,id),en=c.locale==="en",title=manifest.sections.find(section=>section.id===id)?.title;
  if(id==="cover")return <CoverSection couple={c.couple} weddingDate={c.weddingDate} title={c.coverTitle} locale={c.locale}/>;
  if(id==="greeting")return <Section title={c.greeting.heading} className="ml-greeting" scene="garden"><p className="ml-prose" data-ml-reveal="copy">{c.greeting.text}</p>{guest&&<p className="ml-guest" data-ml-reveal="copy">{en?"With love, to":"Kepada Yth."}<strong>{guest}</strong></p>}<p className="ml-quote" data-ml-reveal="copy">{c.couple.quote}</p></Section>;
  if(id==="couple")return <CoupleSection couple={c.couple} locale={c.locale}/>;
  if(id==="lovestory")return c.entitlements.story?<StorySection chapters={c.loveStory} locale={c.locale}/>:null;
  if(id==="akad"||id==="resepsi")return <EventSection config={c} kind={id}/>;
  if(id==="dresscode")return <DressCodeSection dressCode={c.dressCode} locale={c.locale}/>;
  if(id==="gallery")return <GallerySection photos={c.gallery} locale={c.locale}/>;
  if(id==="video")return c.entitlements.video?<VideoSection src={videoUrl} poster={c.gallery[0]?.src} locale={c.locale} mode={mode} couple={c.couple}/>:null;
  if(id==="rsvp")return <Section dark className="ml-rsvp-section" scene="canopy"><div className="ml-form-sheet"><span className="ml-form-flourish" aria-hidden="true"><Ornament name="melayu-songket-v2"/></span><RSVPSection locale={c.locale} mode={mode} guest={guest} submitResponse={submitResponse}/></div></Section>;
  if(id==="gift")return <Section title={en?"A token of love":"Tanda Kasih"} className="ml-gift-section" scene="canopy"><Gifts config={c} en={en}/></Section>;
  if(id==="rundown")return <RundownSection rundown={c.rundown} locale={c.locale}/>;
  if(id==="turut")return <FamiliesSection families={c.turutMengundang} locale={c.locale}/>;
  if(id==="closing")return <><Section title={c.closing.heading} dark className="ml-closing" scene="garden"><p className="ml-prose" data-ml-reveal="copy">{c.closing.text}</p>{safeUrl(c.gallery[0]?.src,true)&&<div className="ml-portrait" data-ml-reveal="photo"><img src={safeUrl(c.gallery[0].src,true)} alt={en?"The couple":"Kedua mempelai"} loading="lazy"/></div>}<p className="ml-signature" data-ml-reveal="heading">{c.couple.bride.name} &amp; {c.couple.groom.name}</p><p data-ml-reveal="copy">{c.closing.source}</p></Section><ElegantBrandFooter locale={c.locale}/></>;
  return <Section title={title}><p>{en?"Details to follow":"Informasi menyusul"}</p></Section>;
}

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const appearance=(mode!=="catalog"&&config.entitlements.customStyle?appearanceVariables(style):{}) as Record<string,string>;
  appearance["--on-accent"]=accentInk(appearance["--accent"]||"#18513F");
  const film=config.entitlements.video?videoUrl:null;
  const motion=useMelayuMotion({mode,allowed:style?.animation!==false,rich:config.entitlements.customStyle,sectionKey:JSON.stringify(config)});
  const rich=mode!=="private"&&style?.animation!==false&&config.entitlements.customStyle;
  return <AudioProvider music={config.music}><main ref={motion.root} className="ml-master app-shell" lang={config.locale} data-mode={mode} style={appearance as CSSProperties}><SectionScrollEngine manifest={{...manifest,slides:manifest.sections}} config={config} videoUrl={film} animation={false} renderSlide={section=><RenderSection id={section.id} config={config} mode={mode} guest={guest} videoUrl={film} submitResponse={submitResponse}/>}/><GardenParticles enabled={rich}/></main></AudioProvider>;
}
