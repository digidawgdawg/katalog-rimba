import {useRef,type CSSProperties} from 'react';
import SectionScrollEngine from '../../../../../_shared/components/SectionScrollEngine';
import AudioProvider from '../../../../../_shared/components/InvitationAudio';
import type {Appearance} from '../../../../../_shared/lib/useRimbaRenderer';
import manifest from '../../template.manifest.json';
import type {InvitationConfig,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {accentInk,appearanceVariables,asset,safeUrl,visibleConfig,visibleSections} from '../lib/presentation.mjs';
import {useStoryMotion} from '../lib/useStoryMotion';
import RenderSection from './RenderSection';

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
  const root=useRef<HTMLElement>(null),locale=config.locale;
  const content=visibleConfig(config) as InvitationConfig,t=getCopy(locale),video=config.entitlements.video?safeUrl(videoUrl,true):'';
  const ids:string[]=visibleSections(content,video),reader={...content,sections:{order:ids,enabled:Object.fromEntries(ids.map(id=>[id,true]))}};
  const custom=config.entitlements.customStyle,variables=(custom?appearanceVariables(style):{}) as Record<string,string>;
  variables['--accent-ink']=accentInk(variables['--accent']||'#677013');
  const animation=style?.animation!==false,ambient=custom&&mode!=='private'&&animation&&style?.decorations!==false;
  useStoryMotion(root,animation,JSON.stringify([ids,config.sectionPhotos,config.loveStory]),ambient);
  return <AudioProvider music={content.music}><main ref={root} className="or-master master-shell" data-motion-authored lang={locale} style={variables as CSSProperties} data-mode={mode} data-premium={custom?'true':'false'} data-animation={animation?'on':'off'} data-ambient={ambient?'on':'off'}>
        <div className="or-backdrop" aria-hidden="true"><img src={asset('or-backdrop')} width={1080} height={2340} alt="" fetchPriority="high" decoding="async"/></div>
        <SectionScrollEngine manifest={{...manifest,slides:manifest.slides.map(slide=>({...slide,title:t[slide.id as keyof typeof t]||slide.title}))}} config={reader} videoUrl={video&&ids.includes('video')?video:null} animation={false} labels={{navigation:t.cover,open:t.cover,opening:t.waiting,previous:locale==='en'?'Previous':'Sebelumnya',next:locale==='en'?'Next':'Berikutnya',select:locale==='en'?'Choose section':'Pilih bagian',progress:t.progress,empty:t.error}} renderSlide={slide=><RenderSection id={slide.id} config={content} locale={locale} mode={mode} guest={guest} videoUrl={video} submitResponse={submitResponse} animated={animation} sectionIds={ids}/>}/>
  </main></AudioProvider>;
}
