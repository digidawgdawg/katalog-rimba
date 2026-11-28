import {youtubeVideoId} from '../../../../../_shared/lib/youtube-video.mjs';
import { useRef, type CSSProperties } from "react";
import { useSectionEntrance } from "../../../../../_shared/lib/useSectionEntrance";
import SlideshowEngine, { type SlideManifest } from "../../../../../_shared/components/SlideshowEngine";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Mode, ResponseData } from "../lib/config-types";
import { getCopy } from "../lib/i18n";
import { appearanceVariables, safeUrl, visibleConfig } from "../lib/presentation.mjs";
import CinematicBackdrop from "./CinematicBackdrop";
import { withSectionPhotos } from "../../../../../_shared/lib/section-photos";
import MusicPlayer from "./MusicPlayer";
import RenderSection from "./RenderSection";

const defaultBackdrop = `${process.env.NEXT_PUBLIC_RENDERER_BASE || ""}/video/couple-film.mp4`;

export default function MasterInvitation({ config, mode, guest, style, videoUrl, submitResponse }: { config: InvitationConfig; mode: Mode; guest: string; style?: Appearance; videoUrl?: string|null; submitResponse:(data:ResponseData)=>Promise<void> }) {
  const locale=config.locale;
  const t=getCopy(locale),content=visibleConfig(config);
  const translated:SlideManifest={...manifest,slides:manifest.slides.map(slide=>({...slide,title:t[slide.id as keyof typeof t]??slide.title}))};
  const variables:CSSProperties=mode!=="catalog" && config.entitlements.customStyle ? appearanceVariables(style) as CSSProperties : {};
  const video=config.entitlements.video ? safeUrl(videoUrl,true) : null;
  const backgroundVideo=config.entitlements.video ? (mode!=="catalog" && !youtubeVideoId(video) ? video : null) || defaultBackdrop : null;
  const cover=withSectionPhotos(config,"cover");
  const poster=cover.gallery[0]?.src || cover.couple.bride.photo || cover.couple.groom.photo;
  const motionOff=config.entitlements.customStyle && style?.animation===false;
  const root=useRef<HTMLElement>(null);
  useSectionEntrance(root,!motionOff,JSON.stringify([content.sections,content.gallery,content.loveStory,content.dressCode,locale,video]),"mb");
  return <main ref={root} className="mb-master app-shell master-shell" lang={locale} style={variables} data-mode={mode} data-animation={motionOff?"off":"on"}>
    <CinematicBackdrop src={backgroundVideo} poster={poster} paused={motionOff}/>
    <aside className="mb-atmosphere" aria-hidden="true"><div><span>{config.couple.bride.name}<em>&</em>{config.couple.groom.name}</span><p>{config.coverTitle}</p></div></aside>
    <div className="mb-deck">
      <MusicPlayer src={config.music.src||config.music.file}/>
      <SlideshowEngine manifest={translated} config={content} videoUrl={video} labels={t} openingDurationMs={manifest.navigation.openingDurationMs} animation={false} renderSlide={slide=><RenderSection id={slide.id} config={content} locale={locale} mode={mode} guest={guest} videoUrl={video} submitResponse={submitResponse}/>}/>
    </div>
  </main>;
}
