import {useRef,type CSSProperties} from 'react';
import SectionScrollEngine from '../../../../../_shared/components/SectionScrollEngine';
import AudioProvider from '../../../../../_shared/components/InvitationAudio';
import type {Appearance} from '../../../../../_shared/lib/useRimbaRenderer';
import manifest from '../../template.manifest.json';
import type {InvitationConfig,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {accentInk,appearanceVariables,safeUrl,visibleConfig,visibleSections} from '../lib/presentation.mjs';
import {useBleuetMotion} from '../lib/useBleuetMotion';
import RenderSection from './RenderSection';
export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const root=useRef<HTMLElement>(null),locale=config.locale;
  const content=visibleConfig(config) as InvitationConfig,t=getCopy(locale),video=config.entitlements.video?safeUrl(videoUrl,true):'';
  const ids:string[]=visibleSections(content,video),reader={...content,sections:{order:ids,enabled:Object.fromEntries(ids.map(id=>[id,true]))}};
  const custom=config.entitlements.customStyle,variables=(custom?appearanceVariables(style):{}) as Record<string,string>;
  variables['--accent-ink']=accentInk(variables['--accent']||'#3F5876');
  const animation=custom&&style?.animation!==false,decorations=animation&&style?.decorations!==false;
  useBleuetMotion(root,animation,JSON.stringify([ids,config.sectionPhotos,config.loveStory,config.gallery,config.events,config.dressCode]));
  return <AudioProvider music={content.music}><main ref={root} className="bj-master master-shell" lang={locale} style={variables as CSSProperties} data-mode={mode} data-animation={animation?'on':'off'}>
    {decorations&&<div className="bj-petals" aria-hidden="true">{Array.from({length:10},(_,i)=><i key={i} style={{left:((i*29+7)%100)+'%',width:(11+i%4*2)+'px','--fall-time':(17+i%5*2)+'s','--fall-delay':(-i*2.7)+'s','--fall-drift':(i%2?-45:55)+'px'} as CSSProperties}/>)}</div>}
    <SectionScrollEngine manifest={{...manifest,slides:manifest.slides.map(slide=>({...slide,title:t[slide.id as keyof typeof t]||slide.title}))}} config={reader} videoUrl={video&&ids.includes('video')?video:null} animation={false} labels={{navigation:t.cover,open:t.cover,opening:t.waiting,previous:locale==='en'?'Previous':'Sebelumnya',next:locale==='en'?'Next':'Berikutnya',select:locale==='en'?'Choose section':'Pilih bagian',progress:t.progress,empty:t.error}} renderSlide={slide=><RenderSection id={slide.id} config={content} locale={locale} mode={mode} guest={guest} videoUrl={video} submitResponse={submitResponse}/>}/>
  </main></AudioProvider>;
}
