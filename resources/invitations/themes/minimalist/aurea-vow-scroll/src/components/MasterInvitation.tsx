import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import { useAureaMotion } from "../lib/useAureaMotion";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { accentInk, appearanceVariables, visibleSections } from "../lib/presentation.mjs";
import AudioProvider from "./AudioProvider";
import { BotanicalArt } from "./Ornaments";
import palette from "../../invitation.config.json";
import ScrollExperience from "./ScrollExperience";
import MusicPlayer from "./MusicPlayer";
import RenderSection from "./RenderSection";
import BotanicalMargins from "./BotanicalMargins";

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}) {
 const [locale,setLocale]=useState<Locale>(config.locale);
 useEffect(()=>setLocale(config.locale),[config.locale]);
 const t=getCopy(locale),ids=visibleSections(manifest,config,videoUrl),sections=manifest.sections.filter(section=>ids.includes(section.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)).map(section=>({...section,title:t[section.id as keyof typeof t]??section.title}));
 const variables=(mode==="catalog"?{}:config.entitlements.customStyle?appearanceVariables(style):{}) as Record<string,string>;
 variables["--on-accent"]=accentInk(variables["--accent"]??palette.theme.colors.accent);
 if(variables["--font-display"])variables["--font-script"]=variables["--font-display"];
 const animated=style?.animation!==false;
 const decorations=animated&&(style?.decorations??config.entitlements.customStyle);
 const motionRoot=useRef<HTMLElement>(null);
 useAureaMotion(motionRoot,animated,JSON.stringify([ids,config,locale,videoUrl]));
 if(!sections.length)return <main className="av-loading" role="status">{t.empty}</main>;
 return <AudioProvider music={config.music}><main ref={motionRoot} className="av-master app-shell" lang={locale} data-mode={mode} style={variables as CSSProperties} data-animation={animated?"on":"off"} data-decoration-animation={decorations?"on":"off"}>
  <aside className="av-atmosphere" aria-hidden="true"><BotanicalArt/><p>{config.coverTitle}</p><span>{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</span><BotanicalArt className="av-atmosphere-leaf"/></aside>
  <div className="av-deck"><ScrollExperience prefix="av" sections={sections} animated={false} renderHeader={()=>null} renderSection={(section,navigate)=><><BotanicalMargins sectionId={section.id}/><RenderSection id={section.id} config={config} locale={locale} mode={mode} guest={guest} videoUrl={config.entitlements.video?videoUrl:null} submitResponse={submitResponse} navigate={navigate}/></>}/><div className="av-floating-controls"><MusicPlayer locale={locale} title={config.music.title}/></div></div>
 </main></AudioProvider>;
}
