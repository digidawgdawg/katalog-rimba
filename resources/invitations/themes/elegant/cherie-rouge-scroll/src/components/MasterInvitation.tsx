import type {CSSProperties} from 'react';
import SectionScrollEngine from '../../../../../_shared/components/SectionScrollEngine';
import {withSectionPhotos} from '../../../../../_shared/lib/section-photos';
import type {Appearance} from '../../../../../_shared/lib/useRimbaRenderer';
import manifest from '../../template.manifest.json';
import type {InvitationConfig,Mode,ResponseData} from '../lib/config-types';
import {visibleSections,appearanceVariables,accentInk} from '../lib/presentation.mjs';
import {getCopy} from '../lib/i18n';
import AudioProvider from './AudioProvider';
import MusicPlayer from './MusicPlayer';
import RenderSection from './RenderSection';

export default function MasterInvitation({config,mode,guest,style,videoUrl,submitResponse}:{config:InvitationConfig;mode:Mode;guest:string;style?:Appearance;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
 const ids=visibleSections(manifest,config,videoUrl),t=getCopy(config.locale);
 const variables=(config.entitlements.customStyle?appearanceVariables(style):{}) as Record<string,string>;
 variables['--on-accent']=accentInk(variables['--accent']||'#791D29');
 const slides=ids.map(id=>({id,title:t[id as keyof typeof t]||id}));
 return <AudioProvider music={config.music}><main className="cr-master" lang={config.locale} data-mode={mode} data-animation={style?.animation===false?'off':'on'} data-decorations={config.entitlements.customStyle&&style?.decorations!==false?'on':'off'} style={variables as CSSProperties}>
  <SectionScrollEngine manifest={{templateId:config.templateId,version:config.templateVersion,slides,navigation:{axis:'vertical',durationMs:0}}} config={{sections:{order:ids,enabled:Object.fromEntries(ids.map(id=>[id,true]))}}} videoUrl={config.entitlements.video?videoUrl:null} animation={false} renderSlide={slide=><div className={'cr-scene cr-scene-'+slide.id}><RenderSection id={slide.id} config={withSectionPhotos(config,slide.id)} mode={mode} guest={guest} videoUrl={videoUrl} submitResponse={submitResponse}/></div>}/>
  <MusicPlayer locale={config.locale} title={config.music.title}/>
 </main></AudioProvider>;
}
