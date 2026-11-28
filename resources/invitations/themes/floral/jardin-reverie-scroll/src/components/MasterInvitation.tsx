import {useEffect,useRef,useState,type CSSProperties} from 'react';
import SectionScrollEngine from '../../../../../_shared/components/SectionScrollEngine';
import AudioProvider from '../../../../../_shared/components/InvitationAudio';
import type {Appearance} from '../../../../../_shared/lib/useRimbaRenderer';
import manifest from '../../template.manifest.json';
import type {InvitationConfig,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {accentInk,appearanceVariables,safeUrl,visibleConfig,visibleSections} from '../lib/presentation.mjs';
import {useJardinMotion} from '../lib/useJardinMotion';
import {restoreJardinEditorAmbient,setJardinAmbient} from '../lib/section-motion.mjs';
import RenderSection from './RenderSection';
import {SectionGarden,GardenPetals} from './GardenDecor';
export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const root=useRef<HTMLElement>(null),locale=config.locale,[gardenPaused,setGardenPaused]=useState(false);
  const previousDecorations=useRef<boolean|undefined>(undefined);
  const content=visibleConfig(config) as InvitationConfig,t=getCopy(locale),video=config.entitlements.video?safeUrl(videoUrl,true):'';
  const ids:string[]=visibleSections(content,video),reader={...content,sections:{order:ids,enabled:Object.fromEntries(ids.map(id=>[id,true]))}};
  const custom=config.entitlements.customStyle,variables=(custom?appearanceVariables(style):{}) as Record<string,string>;
  variables['--accent-ink']=accentInk(variables['--accent']||'#304B3B');
  const animation=custom&&style?.animation!==false;
  const decorations=animation&&style?.decorations!==false;
  useJardinMotion(root,animation,decorations,JSON.stringify([ids,content]));
  useEffect(()=>{
    const doc=root.current?.ownerDocument;if(!doc)return;
    const sync=()=>setGardenPaused(doc.documentElement.dataset.rimbaAmbient==='off');
    doc.addEventListener('rimba-ambient-change',sync);sync();
    return()=>doc.removeEventListener('rimba-ambient-change',sync);
  },[]);
  useEffect(()=>{
    const doc=root.current?.ownerDocument;
    if(doc){
      restoreJardinEditorAmbient(doc,previousDecorations.current,decorations,mode);
      setGardenPaused(doc.documentElement.dataset.rimbaAmbient==='off');
    }
    previousDecorations.current=decorations;
  },[decorations,mode]);
  const toggleGarden=()=>{
    const doc=root.current?.ownerDocument;if(!doc)return;
    const paused=!gardenPaused;setGardenPaused(paused);setJardinAmbient(doc,!paused);
  };
  return <AudioProvider music={content.music}><main ref={root} className="jr-master master-shell" lang={locale} style={variables as CSSProperties} data-mode={mode} data-animation={animation?'on':'off'} data-garden-paused={gardenPaused?'true':'false'} data-decorations={decorations?'on':'off'}>
    {decorations&&<GardenPetals/>}
    <SectionScrollEngine manifest={{...manifest,slides:manifest.slides.map(slide=>({...slide,title:t[slide.id as keyof typeof t]||slide.title}))}} config={reader} videoUrl={video&&ids.includes('video')?video:null} animation={false} labels={{navigation:t.cover,open:t.cover,opening:t.waiting,previous:locale==='en'?'Previous':'Sebelumnya',next:locale==='en'?'Next':'Berikutnya',select:locale==='en'?'Choose section':'Pilih bagian',progress:t.progress,empty:t.error}} renderSlide={slide=><div className={'jr-scene jr-scene-'+slide.id}><SectionGarden id={slide.id}/><RenderSection id={slide.id} config={content} locale={locale} mode={mode} guest={guest} videoUrl={video} submitResponse={submitResponse}/></div>}/>
    {decorations&&<button type="button" className="jr-motion-control" aria-pressed={gardenPaused} onClick={toggleGarden} aria-label={locale==='en'?(gardenPaused?'Resume floral motion':'Pause floral motion'):(gardenPaused?'Lanjutkan gerak bunga':'Jeda gerak bunga')}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M5 20C3 8 12 3 21 3c0 12-8 19-16 17Zm0 0L18 6"/>{gardenPaused&&<path d="M3 3 21 21"/>}</svg></button>}
  </main></AudioProvider>;
}
