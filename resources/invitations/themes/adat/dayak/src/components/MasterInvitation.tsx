import { type CSSProperties } from "react";
import AudioProvider from "../../../../../_shared/components/InvitationAudio";
import SectionScrollEngine from "../../../../../_shared/components/SectionScrollEngine";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Mode, ResponseData } from "../lib/config-types";
import { asset, appearanceVariables } from "../lib/presentation.mjs";
import { getCopy } from "../lib/i18n";
import { useDayakMotion } from "../lib/useDayakMotion";
import RenderSection from "./RenderSection";
import { DayakPremiumContext } from "./Ornaments";

export function visibleSections(config:InvitationConfig,videoUrl?:string|null){
  const known=new Set(manifest.slides.map(slide=>slide.id)),rights=config.entitlements;
  return [...new Set(config.sections.order)].filter(id=>{
    if(!known.has(id)||config.sections.enabled[id]!==true)return false;
    if(["lovestory","resepsi","dresscode"].includes(id)&&!rights.story)return false;
    if(["rundown","turut"].includes(id)&&!rights.customStyle)return false;
    if(id==="lovestory"&&!config.loveStory.length)return false;
    if(id==="rundown"&&!config.rundown.akad.length&&!config.rundown.resepsi.length)return false;
    if(id==="turut"&&!config.turutMengundang.length)return false;
    if(id==="video"&&(!rights.video||!videoUrl))return false;
    if(id==="gift"&&!config.bankAccounts.length&&!(rights.shipping&&config.giftShipping))return false;
    return true;
  });
}

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const locale=config.locale;
  const t=getCopy(locale),ids=visibleSections(config,videoUrl),animated=style?.animation!==false,root=useDayakMotion(animated,ids.join(","),config);
  const theme=(config as InvitationConfig&{theme?:{colors?:Record<string,string>}}).theme;
  const colors=Object.fromEntries(Object.entries(theme?.colors??{}).filter(([key,value])=>/^[a-z][a-zA-Z0-9]{0,30}$/.test(key)&&/^#[a-f\d]{6}$/i.test(value)).map(([key,value])=>[`--${key}`,value]));
  const variables={...colors,...(mode==="catalog"?{}:config.entitlements.customStyle?appearanceVariables(style):{})};
  const content={...config,sections:{...config.sections,order:ids}};
  function open(){const next=ids.find(id=>id!=="cover"),target=next?root.current?.querySelector<HTMLElement>(`[data-slide-id="${next}"]`):null;if(!target)return;document.dispatchEvent(new CustomEvent("invitation-open"));target.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});target.focus({preventScroll:true});history.replaceState(null,"",`${location.pathname}${location.search}#slide=${next}`);}
  function footer(){return <footer className="dy-footer"><div className="dy-brand" aria-label="Rimba Digital"><img src={asset("icon.png")} alt="Rimba Digital" width={40} height={40} loading="lazy" decoding="async"/></div></footer>;}
  return <AudioProvider music={config.music}><DayakPremiumContext.Provider value={mode!=="private"&&animated&&config.entitlements.customStyle}><main ref={root} className="dy-master app-shell" lang={locale} style={variables as CSSProperties} data-mode={mode} data-premium={config.entitlements.customStyle?"true":"false"} data-motion={animated?"on":"off"} data-ambient="on"><div className="dy-paper"><SectionScrollEngine manifest={manifest} config={content} animation={false} videoUrl={config.entitlements.video?videoUrl:null} renderSlide={slide=><><RenderSection id={slide.id} config={config} locale={locale} mode={mode} guest={guest} videoUrl={config.entitlements.video?videoUrl:null} submitResponse={submitResponse} onOpen={open}/>{slide.id===ids.at(-1)&&footer()}</>}/></div></main></DayakPremiumContext.Provider></AudioProvider>;
}
