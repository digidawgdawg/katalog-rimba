"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import { useRimbaRenderer } from "../../../../../../_shared/lib/useRimbaRenderer";
import MasterInvitation from "../../components/MasterInvitation";
import type { InvitationConfig } from "../../lib/config-types";
import { isInvitationConfig } from "../../lib/validate-config";

class RenderBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <main className="editorial-loading" role="alert"><h1>Undangan belum dapat ditampilkan.</h1><p>Muat ulang halaman atau hubungi pemilik undangan.</p><button type="button" onClick={() => window.location.reload()}>Muat ulang</button></main> : this.props.children; }
}

export default function RimbaInvitation() {
  const { settings, submitResponse } = useRimbaRenderer<InvitationConfig>("modern-editorial-slideshow", { maxPayloadBytes: 1048576, sessionMaxAgeMs: 8 * 60 * 60 * 1000, validateConfig: isInvitationConfig });
  const [guest, setGuest] = useState("");
  const [waiting, setWaiting] = useState(false);
  useEffect(() => {
    setGuest((new URLSearchParams(location.search).get("to") ?? "").slice(0, 100));
    const timer = setTimeout(() => setWaiting(true), 12000);
    return () => clearTimeout(timer);
  }, []);
  if (!settings) return <main className="editorial-loading" aria-live="polite"><span>RIMBA</span><p>{waiting ? "Buka undangan melalui preview katalog atau tautan undangan dari Rimba." : "Menyiapkan undangan…"}</p></main>;
  if (settings.config.schemaVersion !== 1 || settings.config.templateVersion !== "1.0.0") return <main className="editorial-loading" role="alert">Versi data undangan belum didukung. Silakan muat ulang halaman.</main>;
  return <RenderBoundary><MasterInvitation config={settings.config} mode={settings.mode} guest={guest} appearance={settings.style} videoUrl={settings.videoUrl} submitResponse={submitResponse}/></RenderBoundary>;
}
