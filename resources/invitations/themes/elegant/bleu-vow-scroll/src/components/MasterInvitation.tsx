import { useEffect, useState, type CSSProperties } from "react";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import { useElegantSectionMotion } from "../../../../../_shared/lib/useElegantSectionMotion";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { accentInk, appearanceVariables, visibleSections } from "../lib/presentation.mjs";
import AudioProvider from "./AudioProvider";
import { InkArt } from "./Ornaments";
import palette from "../../invitation.config.json";
import ScrollExperience from "./ScrollExperience";
import MusicPlayer from "./MusicPlayer";
import RenderSection from "./RenderSection";
import InkMargins from "./InkMargins";
import {useBleuOrnaments} from "../lib/useBleuOrnaments";

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}) {
 const [locale,setLocale]=useState<Locale>(config.locale);
 useEffect(()=>setLocale(config.locale),[config.locale]);
 const t=getCopy(locale),ids=visibleSections(manifest,config,videoUrl),sections=manifest.sections.filter(section=>ids.includes(section.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)).map(section=>({...section,title:t[section.id as keyof typeof t]??section.title}));
 const variables=(mode==="catalog"?{}:config.entitlements.customStyle?appearanceVariables(style):{}) as Record<string,string>;
 variables["--on-accent"]=accentInk(variables["--accent"]??palette.theme.colors.accent);
 if(variables["--font-display"])variables["--font-script"]=variables["--font-display"];
 const animated=style?.animation!==false;
 const motionRoot=useElegantSectionMotion(animated,ids.join(","),"bv",".bv-cover-pavilion,.bv-cover-invitation,.bv-gallery-photo .bv-framed-photo,.bv-closing-portrait,.elegant-brand-footer");
 useBleuOrnaments(motionRoot,animated&&config.entitlements.customStyle&&mode!=="private",ids.join(","));
 if(!sections.length)return <main className="bv-loading" role="status">{t.empty}</main>;
 return <AudioProvider music={config.music}><main ref={motionRoot} className="bv-master app-shell" lang={locale} data-mode={mode} data-premium={config.entitlements.customStyle?"true":"false"} style={variables as CSSProperties} data-animation={animated?"on":"off"}>
  <aside className="bv-atmosphere" aria-hidden="true"><InkArt kind="pavilion"/><p>{config.coverTitle}</p><span>{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</span><InkArt kind="tree" className="bv-atmosphere-tree"/></aside>
  <div className="bv-deck"><ScrollExperience prefix="bv" sections={sections} animated={false} renderHeader={()=>null} renderSection={(section,navigate)=><><InkMargins sectionId={section.id} premium={config.entitlements.customStyle}/><RenderSection id={section.id} config={config} locale={locale} mode={mode} guest={guest} videoUrl={config.entitlements.video?videoUrl:null} submitResponse={submitResponse} navigate={navigate} animated={animated}/></>}/><div className="bv-floating-controls"><MusicPlayer locale={locale} title={config.music.title}/></div></div>
 </main></AudioProvider>;
}
