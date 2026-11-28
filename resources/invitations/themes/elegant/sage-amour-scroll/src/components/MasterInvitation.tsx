import { useEffect, useState, type CSSProperties } from "react";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { accentInk, appearanceVariables, visibleSections } from "../lib/presentation.mjs";
import AudioProvider from "./AudioProvider";
import { useElegantSectionMotion } from "../../../../../_shared/lib/useElegantSectionMotion";
import { Bloom } from "./Ornaments";
import ScrollExperience from "./ScrollExperience";
import MusicPlayer from "./MusicPlayer";
import RenderSection from "./RenderSection";

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const [locale,setLocale]=useState<Locale>(config.locale);
  useEffect(()=>setLocale(config.locale),[config.locale]);
  const t=getCopy(locale),ids=visibleSections(manifest,config,videoUrl),sections=manifest.sections.filter(section=>ids.includes(section.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)).map(section=>({...section,title:t[section.id as keyof typeof t]??section.title}));
  const variables=(mode==="catalog"?{}:config.entitlements.customStyle?appearanceVariables(style):{}) as Record<string,string>;
  variables["--on-accent"]=accentInk(variables["--accent"]);
  const motionRoot=useElegantSectionMotion(style?.animation!==false,ids.join(","),"sg",".sg-cover-image,.sg-cover-invitation,.elegant-brand-footer");
  if(!sections.length)return <main className="sg-loading" role="status">{t.empty}</main>;
  return <AudioProvider music={config.music}><main ref={motionRoot} className="sg-master app-shell" lang={locale} data-mode={mode} style={variables as CSSProperties} data-animation={style?.animation!==false?"on":"off"}>
    <div className="sg-atmosphere" aria-hidden="true"><p>{config.coverTitle}</p><span>{config.couple.bride.name}<em>&</em>{config.couple.groom.name}</span><Bloom className="sg-background-bloom"/></div>
    <div className="sg-deck"><ScrollExperience prefix="sg" sections={sections} animated={false} renderHeader={()=>null} renderSection={(section,navigate)=><RenderSection id={section.id} config={config} locale={locale} mode={mode} guest={guest} videoUrl={config.entitlements.video?videoUrl:null} submitResponse={submitResponse} navigate={navigate}/>}/><div className="sg-floating-controls"><MusicPlayer locale={locale} title={config.music.title}/></div></div>
  </main></AudioProvider>;
}
