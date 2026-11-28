import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { accentInk, appearanceVariables, visibleSections } from "../lib/presentation.mjs";
import AudioProvider from "./AudioProvider";
import { useSectionEntrance } from "../../../../../_shared/lib/useSectionEntrance";
import { Bloom } from "./Ornaments";
import ScrollExperience from "./ScrollExperience";
import InvitationSettings from "./InvitationSettings";
import MusicPlayer from "./MusicPlayer";
import RenderSection from "./RenderSection";

const palettes:Record<string,Record<string,string>>={original:{},sage:{"--bg":"#F4F6F0","--surface":"#FDFEF8","--surface2":"#D6DDCE","--text":"#34402F","--textMuted":"#5D6756","--accent":"#586B4E","--goldDim":"#BAC4AB"},stone:{"--bg":"#F2F1EE","--surface":"#FCFBF8","--surface2":"#D4D1CB","--text":"#3E3B37","--textMuted":"#66615B","--accent":"#68645D","--goldDim":"#BCB6AB"}};

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const [locale,setLocale]=useState<Locale>(config.locale),[palette,setPalette]=useState("original"),[font,setFont]=useState("original");
  useEffect(()=>setLocale(config.locale),[config.locale]);
  const t=getCopy(locale),ids=visibleSections(manifest,config,videoUrl),sections=manifest.sections.filter(section=>ids.includes(section.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)).map(section=>({...section,title:t[section.id as keyof typeof t]??section.title}));
  const variables=(mode==="catalog"?{...(palettes[palette]??{}),...(font!=="original"?{"--font-display":font}:{})}:config.entitlements.customStyle?appearanceVariables(style):{}) as Record<string,string>;
  variables["--on-accent"]=accentInk(variables["--accent"]);
  const motionRoot=useRef<HTMLElement>(null),animated=style?.animation!==false;
  useSectionEntrance(motionRoot,animated,JSON.stringify([ids,config.gallery,config.loveStory,config.dressCode,locale,videoUrl]),"ol");
  if(!sections.length)return <main className="ov-loading" role="status">{t.empty}</main>;
  return <AudioProvider music={config.music}><main ref={motionRoot} className="ov-master app-shell" lang={locale} data-mode={mode} style={variables as CSSProperties} data-animation={animated?"on":"off"}><div className="ov-atmosphere" aria-hidden="true"><p>{config.coverTitle}</p><span>{config.couple.bride.name}<em>&</em>{config.couple.groom.name}</span><Bloom className="ov-background-bloom"/></div><div className="ov-deck"><ScrollExperience prefix="ov" sections={sections} animated={false} renderHeader={()=>null} renderSection={(section,navigate)=><><RenderSection id={section.id} config={config} locale={locale} mode={mode} guest={guest} videoUrl={config.entitlements.video?videoUrl:null} submitResponse={submitResponse} navigate={navigate}/>{section.id===sections.at(-1)?.id&&<InvitationSettings locale={locale} setLocale={setLocale} demo={mode==="catalog"} palette={palette} font={font} onPalette={setPalette} onFont={setFont}/>}</>}/><MusicPlayer locale={locale}/></div></main></AudioProvider>;
}
