"use client";

import { memo, useEffect, useRef } from "react";
import SlideshowEngine, { type Slide } from "../../../../../_shared/components/SlideshowEngine";
import type { Appearance, ResponseData } from "../../../../../_shared/lib/useRimbaRenderer";
import manifest from "../../template.manifest.json";
import type { InvitationConfig } from "@/lib/config-types";
import MotionProvider from "@/components/shared/MotionProvider";
import DesktopCover from "@/components/shared/DesktopCover";
import MusicPlayer from "@/components/shared/MusicPlayer";
import { renderSection } from "@/components/RenderSection";
import { APPEARANCE_VARIABLES, appearanceVariables } from "@/lib/invitation-appearance";
import WarisanEffects from "@/components/shared/WarisanEffects";

type ContentProps = { id: string; config: InvitationConfig; mode: "catalog" | "private" | "public"; videoUrl?: string | null; submitResponse?: (data: ResponseData) => Promise<void> };
const SECTION_KEYS: Record<string, (keyof InvitationConfig)[]> = {
  cover:["couple","weddingDate","coverTitle","sectionPhotos"], couple:["couple","sectionPhotos"], greeting:["couple","greeting","sectionPhotos"], closing:["couple","closing","sectionPhotos"],
  akad:["couple","events","sectionPhotos"], resepsi:["couple","events","sectionPhotos"], lovestory:["loveStory","sectionPhotos"],
  gallery:["gallery","sectionPhotos"], video:["couple","sectionPhotos"], gift:["bankAccounts"], rundown:["rundown"], turut:["turutMengundang"], dresscode:["dressCode"],
};
const SlideContent = memo(function SlideContent({id, config, mode, videoUrl, submitResponse}: ContentProps) {
  return renderSection(id, config, {videoUrl, mode, submitResponse:mode === "public" ? submitResponse : undefined});
}, (before, after) => before.id === after.id && before.mode === after.mode && before.videoUrl === after.videoUrl
  && before.submitResponse === after.submitResponse && (SECTION_KEYS[after.id] ?? []).every(key => before.config[key] === after.config[key]));

export default function MasterInvitation({config, mode = "catalog", style, videoUrl, submitResponse}: {
  config: InvitationConfig; mode?: "catalog" | "private" | "public"; style?: Appearance; videoUrl?: string | null;
  submitResponse?: (data: ResponseData) => Promise<void>;
}) {
  const shell = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    for (const property of APPEARANCE_VARIABLES) root.style.removeProperty(property);
    const variables = appearanceVariables(style ?? {});
    for (const [property, value] of Object.entries(variables)) root.style.setProperty(property, value);
    return () => {for (const property of APPEARANCE_VARIABLES) root.style.removeProperty(property);};
  }, [style]);
  function section(slide: Slide) {
    return <SlideContent id={slide.id} config={config} mode={mode} videoUrl={videoUrl} submitResponse={submitResponse} />;
  }
  return <MotionProvider animation={style?.animation}><div ref={shell} className="app-shell master-shell ik-warisan-master" data-ik-premium={config.entitlements?.customStyle === true ? "true" : "false"} data-animation={style?.animation === true ? "full" : style?.animation === false ? "off" : "user"}>
    {config.music?.src && <MusicPlayer music={config.music} />}
    <DesktopCover couple={config.couple} weddingDate={config.weddingDate} title={config.coverTitle} />
    <SlideshowEngine manifest={manifest} config={config} videoUrl={videoUrl} renderSlide={section} animation={style?.animation} preview={mode === "private"} />
    <WarisanEffects shell={shell} mode={mode} premium={config.entitlements?.customStyle} animation={style?.animation}/>
  </div></MotionProvider>;
}
