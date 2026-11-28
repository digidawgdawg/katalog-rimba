import { useEffect, useState, type CSSProperties } from "react";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import { useElegantSectionMotion } from "../../../../../_shared/lib/useElegantSectionMotion";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { useChineseMotion } from "../lib/useChineseMotion";
import { accentInk, appearanceVariables, visibleSections } from "../lib/presentation.mjs";
import AudioProvider from "./AudioProvider";
import { Bloom, Lantern } from "./Ornaments";
import ScrollExperience from "./ScrollExperience";
import MusicPlayer from "./MusicPlayer";
import RenderSection from "./RenderSection";
import SectionFlorals, { FloralMotionToggle } from "./SectionFlorals";

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const [locale,setLocale]=useState<Locale>(config.locale);
  const [decorationsPaused,setDecorationsPaused]=useState(false);
  useEffect(()=>setLocale(config.locale),[config.locale]);
  const t=getCopy(locale),ids=visibleSections(manifest,config,videoUrl),sections=manifest.sections.filter(section=>ids.includes(section.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)).map(section=>({...section,title:t[section.id as keyof typeof t]??section.title}));
  const variables=(mode==="catalog"?{}:config.entitlements.customStyle?appearanceVariables(style):{}) as Record<string,string>;
  variables["--on-accent"]=accentInk(variables["--accent"]);
  const animated=style?.animation!==false;
  const decorations=animated&&(style?.decorations??config.entitlements.customStyle);
  const motionRoot=useElegantSectionMotion(animated,ids.join(","),"lx",".lx-cover-image,.lx-cover-invitation,.lx-gallery-feature,.lx-closing-portrait,.elegant-brand-footer,.lx-programme-group li,.lx-silk-palette button");
  useChineseMotion(motionRoot,decorations,ids.join(","));
  if(!sections.length)return <main className="lx-loading" role="status">{t.empty}</main>;
  return <AudioProvider music={config.music}><main ref={motionRoot} className="lx-master app-shell" lang={locale} data-mode={mode} style={variables as CSSProperties} data-animation={animated?"on":"off"} data-decoration-animation={decorations?"on":"off"} data-floral-paused={decorationsPaused?"true":undefined}>
    <div className="lx-atmosphere" aria-hidden="true"><p>{config.coverTitle}</p><span>{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</span><Bloom className="lx-background-bloom"/><Lantern className="lx-background-lantern"/></div>
    <div className="lx-deck"><ScrollExperience prefix="lx" sections={sections} animated={false} renderHeader={()=>null} renderSection={(section,navigate)=><><SectionFlorals sectionId={section.id}/><RenderSection id={section.id} config={config} locale={locale} mode={mode} guest={guest} videoUrl={config.entitlements.video?videoUrl:null} submitResponse={submitResponse} navigate={navigate}/></>}/><div className="lx-floating-controls">{decorations&&<FloralMotionToggle paused={decorationsPaused} locale={locale} onToggle={()=>setDecorationsPaused(value=>!value)}/>}<MusicPlayer locale={locale} title={config.music.title}/></div></div>
  </main></AudioProvider>;
}
