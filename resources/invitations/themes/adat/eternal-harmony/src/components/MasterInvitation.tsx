import { useEffect, useState, type CSSProperties } from "react";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { accentInk, appearanceVariables, visibleSections } from "../lib/presentation.mjs";
import AudioProvider from "./AudioProvider";
import MusicPlayer from "./MusicPlayer";
import RenderSection from "./RenderSection";
import ScrollExperience from "./ScrollExperience";
import { useHarmonyMotion } from "../lib/useHarmonyMotion";

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}) {
  const [locale,setLocale]=useState<Locale>(config.locale);
  useEffect(()=>setLocale(config.locale),[config.locale]);
  const t=getCopy(locale),ids=visibleSections(manifest,config,videoUrl);
  const sections=ids.map(id=>({id,title:t[id as keyof typeof t]??manifest.sections.find(section=>section.id===id)?.title??id}));
  const variables=(mode==="catalog"?{}:config.entitlements.customStyle?appearanceVariables(style):{}) as Record<string,string>;
  variables["--on-accent"]=accentInk(variables["--accent"]);
  const animated=style?.animation!==false;
  const motionRoot=useHarmonyMotion(style?.animation,ids.join(","));
  if(!sections.length)return <main className="eh-loading" role="status">{t.empty}</main>;
  return <AudioProvider music={config.music}><main ref={motionRoot} className="eh-master app-shell" data-motion-authored lang={locale} data-mode={mode} data-animation={animated?"on":"off"} style={variables as CSSProperties}>
    <div className="eh-deck">
      {/* One sheet of rice paper for the whole letter: it never scrolls, so rooms flow into each other without seams. */}
      <div className="eh-paper" aria-hidden="true"/>
      <ScrollExperience prefix="eh" sections={sections} animated={false} renderHeader={()=>null} renderSection={(section,navigate)=><RenderSection id={section.id} config={config} locale={locale} mode={mode} guest={guest} videoUrl={config.entitlements.video?videoUrl:null} submitResponse={submitResponse} navigate={navigate}/>}/>
      <MusicPlayer locale={locale} title={config.music.title}/>
    </div>
  </main></AudioProvider>;
}
