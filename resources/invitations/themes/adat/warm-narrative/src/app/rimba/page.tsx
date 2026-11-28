"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import MotionProvider from "@/components/shared/MotionProvider";
import DesktopCover from "@/components/shared/DesktopCover";
import MusicPlayer from "@/components/shared/MusicPlayer";
import SnapContainer from "@/components/shared/SnapContainer";
import RSVPSection from "@/components/sections/RSVPSection";
import CoverSection from "@/components/sections/CoverSection";
import { VideoSection } from "@/components/sections/PersonalSections";
import { renderSection } from "@/components/RenderSection";
import type { InvitationConfig } from "@/lib/config-types";
import { APPEARANCE_VARIABLES, appearanceVariables, type InvitationAppearance } from "@/lib/invitation-appearance";
import InvitationBoundary from "@/components/shared/InvitationFailure";
import { visibleNarrativeSections } from "@/lib/narrative-sections";

type Settings = {
  config: InvitationConfig;
  mode: "catalog" | "private" | "public";
  style?: InvitationAppearance;
  videoUrl?: string | null;
};
type ResponseData = { name: string; attendance: "yes" | "no"; guests: number; message: string };
const ALLOWED = (process.env.NEXT_PUBLIC_STUDIO_ORIGINS ?? (process.env.RIMBA_BUNDLED_RENDERER === "1" && typeof window !== "undefined" ? window.location.origin : process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000,http://localhost:8000" : ""))
  .split(",").map((origin) => origin.trim()).filter(Boolean);

export default function RimbaInvitation() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const parentOrigin = useRef("");
  const channel = useRef("");
  const pending = useRef(new Map<string, { resolve: () => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>());

  function post(message: Record<string, unknown>) {
    if (parentOrigin.current) window.parent.postMessage({ ...message, channel: channel.current }, parentOrigin.current);
  }

  useEffect(() => {
    channel.current = new URLSearchParams(window.location.search).get("channel") ?? "";
    if (!/^[a-zA-Z0-9]{40}$/.test(channel.current) || !document.referrer) return;
    const origin = new URL(document.referrer).origin;
    if (!ALLOWED.includes(origin) || window.parent === window) return;
    parentOrigin.current = origin;
    const readyTimer = setInterval(() => post({ type: "RIMBA_RENDERER_READY" }), 1000);
    function receive(event: MessageEvent) {
      if (event.source !== window.parent || event.origin !== origin || event.data?.channel !== channel.current) return;
      const data = event.data;
      if (data.type === "RIMBA_RENDERER_CONFIG" && ["catalog", "private", "public"].includes(data.mode) && data.config?.templateId === "warm-narrative"
        && typeof data.config?.couple?.bride?.name === "string" && typeof data.config?.couple?.groom?.name === "string"
        && Array.isArray(data.config?.sections?.order) && data.config?.sections?.enabled) {
        clearInterval(readyTimer);
        setSettings({ config: data.config, mode: data.mode, style: data.style, videoUrl: data.videoUrl });
      }
      if (data.type === "RIMBA_RSVP_RESULT" && typeof data.requestId === "string") {
        const request = pending.current.get(data.requestId);
        if (!request) return;
        clearTimeout(request.timer);
        pending.current.delete(data.requestId);
        if (data.ok === true) request.resolve();
        else request.reject(new Error(typeof data.message === "string" ? data.message : "Konfirmasi belum tersimpan."));
      }
    }
    window.addEventListener("message", receive);
    post({ type: "RIMBA_RENDERER_READY" });
    const requests = pending.current;
    return () => {
      window.removeEventListener("message", receive);
      clearInterval(readyTimer);
      for (const request of requests.values()) clearTimeout(request.timer);
      requests.clear();
    };
  }, []);

  useEffect(() => {
    if (!settings) return;
    for (const property of APPEARANCE_VARIABLES) document.documentElement.style.removeProperty(property);
    const variables = appearanceVariables(settings.style ?? {});
    for (const [property, value] of Object.entries(variables)) {
      document.documentElement.style.setProperty(property, value);
    }
    document.documentElement.toggleAttribute("data-invitation-palette", Boolean(variables["--bg"]));
    post({ type: "RIMBA_RENDERER_RENDERED" });
  }, [settings]);

  async function submitResponse(data: ResponseData): Promise<void> {
    if (settings?.mode !== "public") throw new Error("Konfirmasi tidak tersedia pada preview.");
    const requestId = crypto.randomUUID();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.current.delete(requestId);
        reject(new Error("Konfirmasi belum tersimpan. Silakan coba kembali."));
      }, 20000);
      pending.current.set(requestId, { resolve, reject, timer });
      post({ type: "RIMBA_RSVP_SUBMIT", requestId, data });
    });
  }

  if (!settings) return <main data-rimba-renderer="warm-narrative" style={{ minHeight: "100svh", display: "grid", placeContent: "center", color: "var(--text)" }}><p>Menyiapkan undangan…</p></main>;
  const { config, mode, videoUrl } = settings;
  const ids = visibleNarrativeSections(config.sections, videoUrl);
  return (
    <InvitationBoundary whatsapp={config.support?.whatsapp}>
    <MotionProvider animation={settings.style?.animation}>
      
      <div className="app-shell">
        {(config.music?.src || mode === "catalog") && <MusicPlayer src={config.music?.src} start={config.music?.startSec} end={config.music?.endSec} />}
        <DesktopCover couple={config.couple} weddingDate={config.weddingDate} title={config.coverTitle} />
        <SnapContainer supportWhatsapp={config.support?.whatsapp}>
          {ids.map((id) => <Fragment key={id}>
            {id === "cover" ? <CoverSection couple={config.couple} weddingDate={config.weddingDate} title={config.coverTitle} />
              : id === "rsvp" ? <RSVPSection slug={mode === "public" ? config.rsvp?.slug : undefined} submitResponse={mode === "public" ? submitResponse : undefined} supportWhatsapp={config.support?.whatsapp} />
              : id === "video" && videoUrl ? <VideoSection src={videoUrl} poster={config.sectionPhotos?.video?.[0]?.src} />
              : renderSection(id, config)}
          </Fragment>)}
        </SnapContainer>
      </div>
    </MotionProvider>
    </InvitationBoundary>
  );
}
