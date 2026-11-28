import { useEffect, useState, type CSSProperties } from "react";
import SlideshowEngine, { type SlideManifest } from "../../../../../_shared/components/SlideshowEngine";
import type { Appearance } from "../../../../../_shared/lib/useRimbaRenderer";
import manifest from "../../template.manifest.json";
import type { InvitationConfig, Locale, RendererMode, ResponseData } from "../lib/config-types";
import { appearanceVariables, asset, copy } from "../lib/presentation.mjs";
import RenderSection from "./RenderSection";
import MusicPlayer from "./MusicPlayer";

export default function MasterInvitation({ config, mode, guest, appearance, videoUrl, submitResponse }: { config: InvitationConfig; mode: RendererMode; guest: string; appearance?: Appearance; videoUrl?: string | null; submitResponse: (data: ResponseData) => Promise<void> }) {
  const [locale, setLocale] = useState<Locale>(config.locale === "en" ? "en" : "id");
  useEffect(() => setLocale(config.locale === "en" ? "en" : "id"), [config.locale]);
  const t = copy[locale];
  const translated: SlideManifest = { ...manifest, slides: manifest.slides.map(slide => ({ ...slide, title: t[slide.id as keyof typeof t] ?? slide.title })) };
  return <main className="editorial-master app-shell master-shell" lang={locale} style={appearanceVariables(appearance) as CSSProperties} data-animation={appearance?.animation === false ? "off" : "on"}>
    <aside className="editorial-atmosphere" aria-hidden="true"><img src={asset("rose-backdrop.webp")} alt="" onError={event => { event.currentTarget.style.display = "none"; }}/><div><p>{config.coverTitle || t.invitation}</p><span>{config.couple.bride.name}<em>&</em>{config.couple.groom.name}</span></div></aside>
    <div className="editorial-deck"><div className="editorial-toolbar"><span>RIMBA</span><div role="group" aria-label={t.language}>{(["id", "en"] as Locale[]).map(value => <button type="button" key={value} lang={value} aria-label={value === "id" ? "Bahasa Indonesia" : "English"} aria-pressed={locale === value} onClick={() => setLocale(value)}>{value.toUpperCase()}</button>)}</div></div>
      <SlideshowEngine manifest={translated} config={config} videoUrl={videoUrl} animation={appearance?.animation} openingDurationMs={manifest.navigation.openingDurationMs} labels={t} renderSlide={slide => <RenderSection id={slide.id} config={config} locale={locale} mode={mode} guest={guest} videoUrl={videoUrl} submitResponse={submitResponse}/>}/>
      {mode === "catalog" && <p className="editorial-demo">{t.demo}</p>}
      <MusicPlayer src={config.music.src || config.music.file} locale={locale}/>
    </div>
  </main>;
}
