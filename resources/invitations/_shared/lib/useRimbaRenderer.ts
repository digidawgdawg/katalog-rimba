"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {setInvitationTextOverrides} from './editable-copy.mjs';
import { structuralShare } from "./slideshow-state.mjs";

export type ResponseData = { name: string; attendance: "yes" | "no"; guests: number; message: string };
export type Appearance = { palette?: Record<string, string> | null; customColors?: Partial<Record<'bg'|'surface'|'text'|'accent'|'floral'|'frame',string>> | null; accent?: string; font?: string; fontFamily?: string | null; animation?: boolean | null; decorations?: boolean };
type Settings<T> = { config: T; mode: "catalog" | "private" | "public"; style?: Appearance; videoUrl?: string | null };
type RendererPolicy<T> = { maxPayloadBytes: number; sessionMaxAgeMs: number; validateConfig: (config: unknown) => config is T };
const ALLOWED = (process.env.NEXT_PUBLIC_STUDIO_ORIGINS ?? (process.env.RIMBA_BUNDLED_RENDERER === "1" && typeof window !== "undefined" ? window.location.origin : process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000,http://localhost:8000" : ""))
  .split(",").map(origin => origin.trim()).filter(Boolean);

/** The renderer receives presentation data only. Authentication and RSVP writes remain in Laravel. */
export function useRimbaRenderer<T>(templateId: string, policy?: RendererPolicy<T>) {
  const [settings, setSettings] = useState<Settings<T> | null>(null);
  const origin = useRef("");
  const channel = useRef("");
  const policyRef = useRef(policy);
  policyRef.current = policy;
  const pending = useRef(new Map<string, {resolve: () => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout>}>());
  const post = useCallback((message: Record<string, unknown>) => {
    if (origin.current) window.parent.postMessage({...message, channel: channel.current}, origin.current);
  }, []);

  useEffect(() => {
    channel.current = new URLSearchParams(location.search).get("channel") ?? "";
    if (!/^[a-zA-Z0-9]{40}$/.test(channel.current) || !document.referrer || window.parent === window) return;
    try { origin.current = new URL(document.referrer).origin; } catch { return; }
    if (!ALLOWED.includes(origin.current)) { origin.current = ""; return; }
    const ready = () => post({type:"RIMBA_RENDERER_READY"});
    const timer = setInterval(ready, 1000);
    const requests = pending.current;
    let expired = false;
    const expiration = policyRef.current ? setTimeout(() => {
      expired = true; clearInterval(timer); origin.current = ""; setSettings(null);
      for (const request of requests.values()) { clearTimeout(request.timer); request.reject(new Error("Sesi preview berakhir. Muat ulang undangan.")); }
      requests.clear();
    }, policyRef.current.sessionMaxAgeMs) : null;
    function receive(event: MessageEvent) {
      if (expired || event.source !== window.parent || event.origin !== origin.current || event.data?.channel !== channel.current) return;
      const data = event.data;
      if (policyRef.current) {
        try { if (new TextEncoder().encode(JSON.stringify(data)).byteLength > policyRef.current.maxPayloadBytes) return; } catch { return; }
      }
      if (data.type === "RIMBA_RENDERER_CONFIG" && ["catalog","private","public"].includes(data.mode)
        && data.config?.templateId === templateId && typeof data.config?.couple?.bride?.name === "string"
        && typeof data.config?.couple?.groom?.name === "string" && Array.isArray(data.config?.sections?.order)
        && data.config.sections.order.every((id: unknown) => typeof id === "string") && data.config.sections.enabled) {
        if (policyRef.current && !policyRef.current.validateConfig(data.config)) return;
        clearInterval(timer);
        setInvitationTextOverrides(data.config.textOverrides);
        setSettings(previous => structuralShare(previous, {config:data.config, mode:data.mode, style:data.style, videoUrl:data.videoUrl}));
      }
      if (data.type === "RIMBA_RSVP_RESULT" && typeof data.requestId === "string") {
        const request = requests.get(data.requestId);
        if (!request) return;
        clearTimeout(request.timer); requests.delete(data.requestId);
        if (data.ok === true) request.resolve();
        else {
          if(!["warm-narrative","jardin-reverie-scroll"].includes(templateId)) document.dispatchEvent(new CustomEvent("rimba-master-failure",{detail:{templateId,kind:"rsvp"}}));
          request.reject(new Error(typeof data.message === "string" ? data.message : "Konfirmasi belum tersimpan."));
        }
      }
    }
    window.addEventListener("message", receive); ready();
    return () => { window.removeEventListener("message", receive); clearInterval(timer); if (expiration !== null) clearTimeout(expiration); for (const request of requests.values()) { clearTimeout(request.timer); request.reject(new Error("Preview ditutup.")); } requests.clear(); };
  }, [templateId, post]);

  useEffect(() => { if (settings) post({type:"RIMBA_RENDERER_RENDERED"}); }, [settings, post]);

  const submitResponse = useCallback(async (data: ResponseData): Promise<void> => {
    if (settings?.mode !== "public") throw new Error("Konfirmasi tidak tersedia pada preview.");
    const requestId = crypto.randomUUID();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.current.delete(requestId); if(!["warm-narrative","jardin-reverie-scroll"].includes(templateId)) document.dispatchEvent(new CustomEvent("rimba-master-failure",{detail:{templateId,kind:"rsvp"}})); reject(new Error("Konfirmasi belum tersimpan. Silakan coba kembali.")); }, 20000);
      pending.current.set(requestId, {resolve, reject, timer});
      post({type:"RIMBA_RSVP_SUBMIT", requestId, data});
    });
  }, [settings?.mode, post]);
  return {settings, submitResponse};
}
