import { useEffect, useState, type CSSProperties } from "react";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import { useHeritageMotion } from "../lib/useHeritageMotion";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { accentInk, appearanceVariables, visibleSections } from "../lib/presentation.mjs";
import AudioProvider from "./AudioProvider";
import { Corner, FloralCluster } from "./Ornaments";
import palette from "../../invitation.config.json";
import ScrollExperience from "./ScrollExperience";
import RenderSection from "./RenderSection";
import HeritageStage, { ActiveRoom } from "./HeritageStage";

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}) {
 const [locale,setLocale]=useState<Locale>(config.locale);
 useEffect(()=>setLocale(config.locale),[config.locale]);
 const t=getCopy(locale),ids=visibleSections(manifest,config,videoUrl),sections=manifest.sections.filter(section=>ids.includes(section.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)).map(section=>({...section,title:t[section.id as keyof typeof t]??section.title}));
 const variables=(mode==="catalog"?{}:config.entitlements.customStyle?appearanceVariables(style):{}) as Record<string,string>;
 variables["--on-accent"]=accentInk(variables["--accent"]??palette.theme.colors.accent);
 if(variables["--font-display"])variables["--font-script"]=variables["--font-display"];
 const [room,setRoom]=useState("cover");
 const animated=style?.animation!==false;
 const decorations=animated&&(style?.decorations??config.entitlements.customStyle);
 const motionRoot=useHeritageMotion(style?.animation,ids.join(","));
 if(!sections.length)return <main className="ar-loading" role="status">{t.empty}</main>;
 return <AudioProvider music={config.music}><main ref={motionRoot} className="ar-master app-shell" data-motion-authored lang={locale} data-mode={mode} style={variables as CSSProperties} data-animation={animated?"on":"off"} data-decorations={decorations?'on':'off'}>
  <aside className="ar-atmosphere" aria-hidden="true"><Corner position="tl" className="ar-atmosphere-corner ar-atmosphere-corner-tl"/><Corner position="br" className="ar-atmosphere-corner ar-atmosphere-corner-br"/><p>{config.coverTitle}</p><span>{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</span><FloralCluster className="ar-atmosphere-cluster"/></aside>
  <div className="ar-deck"><HeritageStage active={room}/><ScrollExperience prefix="ar" sections={sections} animated={false} renderHeader={({active})=><ActiveRoom id={active} onChange={setRoom}/>} renderSection={(section,navigate)=><><RenderSection id={section.id} config={config} locale={locale} mode={mode} guest={guest} videoUrl={config.entitlements.video?videoUrl:null} submitResponse={submitResponse} navigate={navigate}/></>}/></div>
 </main></AudioProvider>;
}
