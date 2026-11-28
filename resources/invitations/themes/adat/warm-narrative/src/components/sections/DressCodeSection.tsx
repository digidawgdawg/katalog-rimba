"use client";

import ParallaxScene from "@/components/shared/ParallaxScene";
import { sceneFrame } from "@/components/shared/sceneFrame";
import type { InvitationConfig } from "@/lib/config-types";
import { ASSET_BASE as BASE } from "@/lib/assets";

export default function DressCodeSection({ dressCode }: { dressCode: InvitationConfig["dressCode"] }) {
  const colors = dressCode.colors.filter(color => /^#[0-9a-f]{6}$/i.test(color.hex));
  const avoid = dressCode.avoid.filter(item => item.trim());
  if (!dressCode.theme.trim() && !dressCode.description.trim() && !colors.length && !avoid.length) return null;

  return <section id="dresscode" className="snap-section warm-dresscode" aria-labelledby="dresscode-title">
    <ParallaxScene layers={sceneFrame({ base: BASE, bg: BASE + "/DressCodeBg.webp", density: "light", base_clusters: false, topFrame: false, seam: "overhang" })} />
    <div className="paper-overlay" />
    <div className="warm-section-content warm-dresscode-content">
      <p className="font-label warm-dresscode-eyebrow" data-warm-reveal="rise">Selaras dalam perayaan</p>
      <h2 data-warm-reveal="rise" id="dresscode-title" className="font-display warm-section-title">Dress Code</h2>
      <div className="warm-dresscode-paper">
      {dressCode.theme && <p data-warm-reveal="rise" data-warm-step="1" className="font-display warm-dresscode-theme">{dressCode.theme}</p>}
      {dressCode.description && <p className="font-body warm-dresscode-description">{dressCode.description}</p>}
      {colors.length > 0 && <ul className="warm-dresscode-swatches" aria-label="Pilihan warna busana">
        {colors.map((color, index) => <li key={index} data-warm-reveal="swatch" data-warm-step={index % 3}>
          <span className="warm-fabric-swatch" style={{ backgroundColor: color.hex }} aria-hidden="true" />
          <span className="font-label warm-swatch-name">{color.name || "Warna busana"}</span>
        </li>)}
      </ul>}
      {avoid.length > 0 && <div className="warm-dresscode-avoid"><p className="font-body">Mohon hindari</p><ul className="font-label">{avoid.map((item, index) => <li key={index}>{item}</li>)}</ul></div>}
      <p className="font-body warm-dresscode-note">Pilih warna yang nyaman untuk Anda. Kehadiran Anda adalah bagian terindah dari perayaan ini.</p>
      </div>
    </div>
  </section>;
}
