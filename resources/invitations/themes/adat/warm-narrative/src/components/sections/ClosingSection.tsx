"use client";

import ParallaxScene from "@/components/shared/ParallaxScene";
import { sceneFrame } from "@/components/shared/sceneFrame";
import type { InvitationConfig } from "@/lib/config-types";
import { ASSET_BASE as BASE } from "@/lib/assets";
const LOCAL = process.env.NEXT_PUBLIC_RENDERER_BASE ?? "";

interface ClosingSectionProps {
  couple: InvitationConfig["couple"];
  gallery: InvitationConfig["gallery"];
  closing?: InvitationConfig["closing"];
}

export default function ClosingSection({ couple, closing }: ClosingSectionProps) {
  const copy = closing ?? {
    heading: "Terima Kasih",
    text: "Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya.",
    source: "QS. Ar-Rum: 21",
  };

  return <section id="closing" className="snap-section warm-closing" aria-label="Penutup undangan">
    <ParallaxScene fadeBottom={0} layers={sceneFrame({ base: BASE, bg: BASE + "/ClosingBg.webp", arch: BASE + "/ClosingCanopy.webp", variant: 1, density: "light", topFrame: false })} />
    <div className="paper-overlay" />
    <div className="warm-section-content warm-closing-content">
      {copy.heading && <h2 data-warm-reveal="rise" data-warm-step="2" className="font-display warm-section-title">{copy.heading}</h2>}
      <p data-warm-reveal="photo" className="font-display warm-closing-names"><span>{couple.groom.name}</span><em>&amp;</em><span>{couple.bride.name}</span></p>
      {copy.text && <p data-warm-reveal="rise" data-warm-step="2" className="font-body warm-closing-message">{copy.text}</p>}
      {copy.source && <p className="font-label warm-closing-source">{copy.source}</p>}
      {couple.hashtag && <p className="font-label warm-closing-hashtag">{couple.hashtag}</p>}
    </div>
    <footer className="warm-invitation-footer closing-brand-footer" aria-label="Rimba Digital">
      <img src={`${LOCAL}/icon.png`} alt="Rimba Digital" width={32} height={32} loading="lazy" decoding="async" />
    </footer>
  </section>;
}
