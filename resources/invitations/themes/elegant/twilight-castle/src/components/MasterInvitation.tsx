"use client";

import { memo, useEffect } from "react";
import SlideshowEngine, { type Slide } from "../../../../../_shared/components/SlideshowEngine";
import type { Appearance, ResponseData } from "../../../../../_shared/lib/useRimbaRenderer";
import manifest from "../../template.manifest.json";
import type { InvitationConfig } from "@/lib/config-types";
import MotionProvider from "@/components/shared/MotionProvider";
import DesktopCover from "@/components/shared/DesktopCover";
import MusicPlayer from "@/components/shared/MusicPlayer";
import RoyalRevealController from "@/components/shared/RoyalRevealController";
import { renderSection } from "@/components/RenderSection";
import { APPEARANCE_VARIABLES, appearanceVariables } from "@/lib/invitation-appearance";

type ContentProps = { id: string; config: InvitationConfig; mode: "catalog" | "private" | "public"; videoUrl?: string | null; submitResponse?: (data: ResponseData) => Promise<void> };
const SECTION_KEYS: Record<string, (keyof InvitationConfig)[]> = {
  cover:["couple","weddingDate","coverTitle"], couple:["couple"], greeting:["couple","greeting"], closing:["couple","closing"], video:["gallery"],
  akad:["couple","events"], resepsi:["couple","events"], lovestory:["loveStory"],
  gallery:["gallery"], gift:["bankAccounts"], rundown:["rundown"], turut:["turutMengundang"], dresscode:["dressCode"],
};
const SlideContent = memo(function SlideContent({id, config, mode, videoUrl, submitResponse}: ContentProps) {
  return renderSection(id, config, {videoUrl, submitResponse:mode === "public" ? submitResponse : undefined});
}, (before, after) => before.id === after.id && before.mode === after.mode && before.videoUrl === after.videoUrl
  && before.submitResponse === after.submitResponse && (SECTION_KEYS[after.id] ?? []).every(key => before.config[key] === after.config[key]));

export default function MasterInvitation({config, mode = "catalog", style, videoUrl, submitResponse}: {
  config: InvitationConfig; mode?: "catalog" | "private" | "public"; style?: Appearance; videoUrl?: string | null;
  submitResponse?: (data: ResponseData) => Promise<void>;
}) {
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
  const content = config.loveStory?.length ? config : { ...config, sections: { ...config.sections, enabled: { ...config.sections.enabled, lovestory: false } } };
  return <MotionProvider animation={style?.animation}><div className="app-shell master-shell twilight-master" data-animation={style?.animation === true ? "full" : style?.animation === false ? "off" : "user"}>
    <RoyalRevealController mode={mode} animation={style?.animation} />
    {(config.music?.src || (mode === "catalog" && config.music?.file)) && <MusicPlayer music={config.music} />}
    <DesktopCover couple={config.couple} weddingDate={config.weddingDate} title={config.coverTitle} />
    <SlideshowEngine manifest={manifest} config={content} videoUrl={videoUrl} renderSlide={section} animation={style?.animation} preview={mode === "private"} />
  </div></MotionProvider>;
}
