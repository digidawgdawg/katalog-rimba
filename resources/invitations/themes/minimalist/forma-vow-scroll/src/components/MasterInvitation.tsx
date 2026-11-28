import {useEffect,useState,type CSSProperties} from "react";
import type {Appearance} from "../../../../../_shared/lib/useRimbaRenderer";
import {useElegantSectionMotion} from "../../../../../_shared/lib/useElegantSectionMotion";
import manifest from "../../template.manifest.json";
import palette from "../../invitation.config.json";
import type {InvitationConfig,Locale,Mode,ResponseData} from "../lib/config-types";
import {getCopy} from "../lib/i18n";
import {accentInk,appearanceVariables,visibleSections} from "../lib/presentation.mjs";
import {useOpeningReady} from "../lib/useOpeningReady";
import {useHeartStroke} from "../lib/useHeartStroke";
import AudioProvider from "./AudioProvider";
import {Flourish} from "./Ornaments";
import ScrollExperience from "./ScrollExperience";
import MusicPlayer from "./MusicPlayer";
import RenderSection from "./RenderSection";
export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
 const [locale,setLocale]=useState<Locale>(config.locale);useEffect(()=>setLocale(config.locale),[config.locale]);
 const t=getCopy(locale),ids=visibleSections(manifest,config,videoUrl),sections=manifest.sections.filter(section=>ids.includes(section.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)).map(section=>({...section,title:t[section.id as keyof typeof t]??section.title}));
 const variables=(mode!=="catalog"&&config.entitlements.customStyle?appearanceVariables(style):{}) as Record<string,string>;
 variables["--on-accent"]=accentInk(variables["--accent"]??palette.theme.colors.accent);if(variables["--font-display"])variables["--font-script"]=variables["--font-display"];
 const animated=style?.animation!==false,ready=useOpeningReady(),decorations=animated&&(style?.decorations??config.entitlements.customStyle);
 const motionKey=JSON.stringify([ids,config.sectionPhotos,config.loveStory,config.dressCode]);
 const motionRoot=useElegantSectionMotion(animated&&ready,motionKey,"fv",".fv-gallery-photo .fv-framed-photo,.fv-closing-portrait,.elegant-brand-footer");
 useHeartStroke(motionRoot,animated&&ready,motionKey);
 if(!sections.length)return <main className="fv-loading" role="status">{t.empty}</main>;
 return <AudioProvider music={config.music}><main ref={motionRoot} className="fv-master app-shell" lang={locale} data-mode={mode} data-animation={animated?"on":"off"} data-decoration-animation={decorations?"on":"off"} style={variables as CSSProperties}>
 <aside className="fv-atmosphere" aria-hidden="true"><p>{config.coverTitle}</p><span>{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</span><Flourish/></aside>
 <div className="fv-deck"><ScrollExperience prefix="fv" sections={sections} animated={false} renderHeader={()=>null} renderSection={(section,navigate)=><RenderSection id={section.id} config={config} locale={locale} mode={mode} guest={guest} videoUrl={config.entitlements.video?videoUrl:null} submitResponse={submitResponse} navigate={navigate}/>}/><div className="fv-floating-controls"><MusicPlayer locale={locale} title={config.music.title}/></div></div>
 </main></AudioProvider>;
}
