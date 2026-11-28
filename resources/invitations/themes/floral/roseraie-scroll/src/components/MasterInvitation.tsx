import { useEffect, useState, type CSSProperties } from "react";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Locale, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { accentInk, appearanceVariables, visibleSections } from "../lib/presentation.mjs";
import AudioProvider from "./AudioProvider";
import ScrollExperience from "./ScrollExperience";
import RenderSection from "./RenderSection";
import FallingBotanicals from "../../../../../_shared/components/FallingBotanicals";
import { formatDate } from "../lib/presentation.mjs";
import {useRoseraieMotion} from "../lib/roseraie-motion";

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const [locale,setLocale]=useState<Locale>(config.locale);
  const [previewPlayback,setPreviewPlayback]=useState(0);
  useEffect(()=>setLocale(config.locale),[config.locale]);
  useEffect(()=>{const update=()=>{if(mode==="catalog"&&document.documentElement.dataset.rimbaMotion==="full")setPreviewPlayback(value=>Math.max(value,1));};update();document.addEventListener("rimba-ambient-change",update);return()=>document.removeEventListener("rimba-ambient-change",update);},[mode]);
  const previewOverride=mode==="catalog"&&previewPlayback>0,animated=(previewOverride||style?.animation!==false),motionPreference=previewOverride?"full":"system";
  const t=getCopy(locale),ids=visibleSections(manifest,config,videoUrl),sections=manifest.sections.filter(section=>ids.includes(section.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)).map(section=>({...section,title:t[section.id as keyof typeof t]??section.title}));
  const variables=(mode==="catalog"?{}:config.entitlements.customStyle?appearanceVariables(style):{}) as Record<string,string>;
  variables["--on-accent"]=accentInk(variables["--accent"]);
  const motionRoot=useRoseraieMotion(animated,config.entitlements.customStyle,motionPreference==="full",ids.join(","));
  if(!sections.length)return <main className="rs-loading" role="status">{t.empty}</main>;
  return <AudioProvider music={config.music}>
    <main ref={motionRoot} className="rs-master app-shell" lang={locale} data-mode={mode} style={variables as CSSProperties} data-animation={animated?"on":"off"} data-motion={motionPreference}>
      <aside className="rs-name-panel" aria-hidden="true"><div className="rs-side-copy"><p className="rs-side-title">{config.coverTitle||t.invitation}</p><p className="rs-side-names"><span>{config.couple.bride.name}</span><em>&amp;</em><span>{config.couple.groom.name}</span></p><time dateTime={config.weddingDate}>{formatDate(config.weddingDate,locale)}</time><div className="rs-side-guest"><p>{t.guest}</p><strong>{guest||t.guestDefault}</strong></div></div></aside>
      <div className="rs-deck">
        <ScrollExperience prefix="rs" sections={sections} animated={false} motionPreference={motionPreference} renderHeader={()=>null} renderSection={(section,navigate)=><RenderSection id={section.id} config={config} locale={locale} mode={mode} guest={guest} videoUrl={config.entitlements.video?videoUrl:null} submitResponse={submitResponse} navigate={navigate} previewPlayback={previewPlayback}/>}/>
      </div>
      {config.entitlements.customStyle&&animated&&<FallingBotanicals/>}
    </main>
  </AudioProvider>;
}
