"use client";

import InvitationVideo from '@/components/shared/WarmFilmPlayer';
import type { ReactNode } from "react";
import ParallaxScene from "@/components/shared/ParallaxScene";
import FallingFlowers from "@/components/shared/FallingFlowers";
import BotanicalCorners from "@/components/shared/BotanicalCorners";
import { sceneFrame } from "@/components/shared/sceneFrame";
import { ASSET_BASE as BASE } from "@/lib/assets";
import { imageSource } from "@/lib/image-source";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import type { InvitationConfig } from "@/lib/config-types";

function FramedSection({ id, title, eyebrow, children, className = "" }: { id: string; title: string; eyebrow: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`snap-section ${className}`} aria-labelledby={`${id}-title`} style={{ background: "transparent" }}>
      <ParallaxScene layers={sceneFrame({ base: BASE, bg: `${BASE}/GiftBg.webp`, density: "light", topFrame: false, seam: "overhang" })} />
      <div className="paper-overlay" />
      <FallingFlowers count={8} zIndex={1} />
      <div
        className="warm-personal-content"
        style={{ position: "relative", zIndex: 10, width: "100%", maxWidth: className === "warm-video" ? 560 : 400, padding: "clamp(72px, 12svh, 112px) 28px", textAlign: "center", overflowWrap: "anywhere" }}
      >
        <p data-warm-reveal="rise" className="font-label" style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.28em", textTransform: "uppercase", color: "var(--gold-deep)", textShadow: "0 1px 8px var(--bg)" }}>{eyebrow}</p>
        <h2 data-warm-reveal="rise" data-warm-step="1" id={`${id}-title`} className="font-display" style={{ fontSize: "clamp(30px, 9cqw, 44px)", fontWeight: 400, fontStyle: "italic", color: "var(--gold)", lineHeight: 1.2, margin: "8px 0 32px", textShadow: "0 1px 8px var(--bg)" }}>{title}</h2>
        {children}
      </div>
    </section>
  );
}

export function VideoSection({ src, poster }: { src: string; poster?: string }) {
  if (!src.trim()) return null;
  return (
    <FramedSection id="video" title="Cerita dalam Gerak" eyebrow="Film perayaan" className="warm-video">
      <div data-warm-reveal="photo" className="warm-cinema-mat">
        <div className="warm-cinema-heading"><span className="font-label">Kisah yang hidup</span><span className="warm-cinema-mark" aria-hidden="true" /></div>
        <InvitationVideo src={src} poster={safeUrl(imageSource(poster), true) || undefined} controls playsInline preload="metadata" aria-label="Video kenangan pasangan" onLoadedMetadata={event => {
          const video = event.currentTarget;
          if (video.videoWidth && video.videoHeight) { video.style.aspectRatio = `${video.videoWidth} / ${video.videoHeight}`; }
        }} />
        <BotanicalCorners />
        <p className="font-body warm-cinema-caption">Momen yang ingin kami putar kembali.</p>
      </div>
    </FramedSection>
  );
}

export function RundownSection({ rundown, eventLabels }: { rundown: InvitationConfig["rundown"]; eventLabels?: { akad: string; resepsi: string } }) {
  const groups = (["akad", "resepsi"] as const).map(id => ({
    id,
    title: eventLabels?.[id] || (id === "akad" ? "Akad Nikah" : "Resepsi"),
    items: (rundown?.[id] ?? []).filter(item => item.title.trim()),
  })).filter(group => group.items.length);
  if (!groups.length) return null;
  return (
    <FramedSection id="rundown" title="Susunan Acara" eyebrow="Rangkaian hari bahagia">
      <div className="warm-rundown-groups">{groups.map(group => <div key={group.id} className="warm-rundown-group">
        <h3 className="font-display">{group.title}</h3>
        <ol>{group.items.map((item, index) => <li data-warm-reveal="row" data-warm-step={index % 3} key={index} data-with-time={Boolean(item.time)}>
          <span aria-hidden="true" className="warm-rundown-line" data-warm-reveal="rundown-line" data-warm-step={index % 3} />
          {item.time && <time className="font-label">{item.time}</time>}
          <p className="font-body">{item.title}</p>
        </li>)}</ol>
      </div>)}</div>
    </FramedSection>
  );
}

export function InvitingSection({ people }: { people: InvitationConfig["turutMengundang"] }) {
  const names = (people ?? []).filter(person => person.name.trim());
  if (!names.length) return null;
  return (
    <FramedSection id="turut" title="Turut Mengundang" eyebrow="Bersama keluarga tercinta">
      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 24 }}>
        {names.map((person, i) => (
          <li data-warm-reveal="rise" data-warm-step={i % 3} key={i} style={{ padding: "12px 8px", background: "radial-gradient(ellipse, rgba(250,247,242,.9), transparent)", textShadow: "0 1px 8px var(--bg)" }}>
            <p className="font-display" style={{ fontSize: "clamp(18px, 5cqw, 22px)", lineHeight: 1.9, color: "var(--text)", whiteSpace: "pre-line" }}>{person.name}</p>
            {person.note && <p className="font-body" style={{ marginTop: 8, fontSize: 14, fontStyle: "italic", color: "var(--text-muted)", whiteSpace: "pre-line" }}>{person.note}</p>}
          </li>
        ))}
      </ul>
    </FramedSection>
  );
}
