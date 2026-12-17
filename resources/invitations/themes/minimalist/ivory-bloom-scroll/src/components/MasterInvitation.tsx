import { useRef, type CSSProperties } from "react";
import { useSectionEntrance } from "../../../../../_shared/lib/useSectionEntrance";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { appearanceVariables, visibleSections } from "../lib/presentation.mjs";
import { Bloom } from "./Ornaments";
import ScrollExperience from "./ScrollExperience";
import MusicPlayer from "./MusicPlayer";
import RenderSection from "./RenderSection";


export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const locale=config.locale;
  const t=getCopy(locale),ids=visibleSections(manifest,config,videoUrl),sections=manifest.sections.filter(section=>ids.includes(section.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)).map(section=>({...section,title:t[section.id as keyof typeof t]??section.title}));
  const variables=mode==="catalog"?{}:config.entitlements.customStyle?appearanceVariables(style):{};
  const root=useRef<HTMLElement>(null),animated=style?.animation!==false;
  useSectionEntrance(root,animated,JSON.stringify([ids,config.gallery,config.loveStory,config.dressCode,locale,videoUrl]),"ib");
  if(!sections.length)return <main className="iv-loading" role="status">{t.empty}</main>;
  return <main ref={root} className="iv-master app-shell" lang={locale} data-mode={mode} data-animation={animated?"on":"off"} style={variables as CSSProperties}><div className="iv-atmosphere" aria-hidden="true"><p>{config.coverTitle}</p><span>{config.couple.bride.name}<em>&</em>{config.couple.groom.name}</span><Bloom className="iv-background-bloom"/></div><div className="iv-deck"><ScrollExperience sections={sections} animated={false} renderHeader={()=>null} renderSection={(section,navigate)=><RenderSection id={section.id} config={config} locale={locale} mode={mode} guest={guest} videoUrl={config.entitlements.video?videoUrl:null} submitResponse={submitResponse} navigate={navigate}/>}/><MusicPlayer src={config.music.src||config.music.file} title={config.music.title} locale={locale}/></div></main>;
}
