"use client";

import { memo, useEffect, useRef } from "react";
import SlideshowEngine, { type Slide } from "../../../../../_shared/components/SlideshowEngine";
import type { Appearance, ResponseData } from "../../../../../_shared/lib/useRimbaRenderer";
import manifest from "../../template.manifest.json";
import type { InvitationConfig } from "@/lib/config-types";
import MotionProvider from "@/components/shared/MotionProvider";
import DesktopCover from "@/components/shared/DesktopCover";
import GoldDust from "@/components/shared/GoldDust";
import KupuAmbient from "@/components/shared/KupuAmbient";
import MusicPlayer from "@/components/MusicPlayer";
import RSVPSection from "@/components/sections/RSVPSection";
import VideoSection from "@/components/sections/VideoSection";
import { renderSection } from "@/components/RenderSection";
import { APPEARANCE_VARIABLES, appearanceVariables } from "@/lib/invitation-appearance";
import { useSectionEntrance } from "../../../../../_shared/lib/useSectionEntrance";
import { useRevealCascade } from "@/components/shared/useRevealCascade";

type ContentProps = { id: string; config: InvitationConfig; mode: "catalog" | "private" | "public"; videoUrl?: string | null; submitResponse?: (data: ResponseData) => Promise<void> };
const SECTION_KEYS: Record<string, (keyof InvitationConfig)[]> = {
  cover:["couple","weddingDate","coverTitle"], couple:["couple"], greeting:["greeting","couple"], closing:["couple","closing"], video:["couple","gallery"],
  akad:["couple","events"], resepsi:["couple","events"], lovestory:["loveStory"],
  gallery:["gallery"], gift:["bankAccounts"], rundown:["rundown"], turut:["turutMengundang"], dresscode:["dressCode"],
};
const SlideContent = memo(function SlideContent({id, config, mode, videoUrl, submitResponse}: ContentProps) {
  if (id === "rsvp") return <RSVPSection submitResponse={mode === "public" ? submitResponse : undefined} />;
  if (id === "video") return <VideoSection src={videoUrl ?? ""} poster={config.gallery[0]?.src} names={`${config.couple.groom.name} & ${config.couple.bride.name}`} />;
  return renderSection(id, config);
}, (before, after) => before.id === after.id && before.mode === after.mode && before.videoUrl === after.videoUrl
  && before.submitResponse === after.submitResponse && (SECTION_KEYS[after.id] ?? []).every(key => before.config[key] === after.config[key]));

export default function MasterInvitation({ config, mode = "catalog", style, videoUrl, submitResponse }: {
  config: InvitationConfig; mode?: "catalog" | "private" | "public"; style?: Appearance; videoUrl?: string | null;
  submitResponse?: (data: ResponseData) => Promise<void>;
}) {
  const root = useRef<HTMLDivElement>(null);
  useSectionEntrance(root, style?.animation !== false, JSON.stringify([config.sections, config.gallery, config.loveStory, config.dressCode, videoUrl]), "prada");
  useRevealCascade(root);
  useEffect(() => {
    const root = document.documentElement;
    for (const property of APPEARANCE_VARIABLES) root.style.removeProperty(property);
    const variables = appearanceVariables(style ?? {});
    for (const [property, value] of Object.entries(variables)) root.style.setProperty(property, value);
    root.toggleAttribute("data-invitation-palette", Boolean(variables["--bg"]));
    root.toggleAttribute("data-invitation-font", Boolean(variables["--font-display"]));
    return () => { for (const property of APPEARANCE_VARIABLES) root.style.removeProperty(property); root.removeAttribute("data-invitation-palette"); root.removeAttribute("data-invitation-font"); };
  }, [style]);

  function section(slide: Slide) {
    return <SlideContent id={slide.id} config={config} mode={mode} videoUrl={videoUrl} submitResponse={submitResponse} />;
  }

  return <MotionProvider animation={style?.animation}><div ref={root} className="app-shell master-shell" data-animation={style?.animation === false ? "off" : undefined}>
    {style?.animation !== false && (style?.decorations ?? mode === "catalog") && <><GoldDust /><KupuAmbient /></>}
    {config.music?.src && <MusicPlayer music={config.music} />}
    <DesktopCover couple={config.couple} weddingDate={config.weddingDate} title={config.coverTitle} />
    <SlideshowEngine manifest={manifest} config={config} videoUrl={videoUrl} renderSlide={section} animation={false} preview={mode === "private"} />
  </div></MotionProvider>;
}
