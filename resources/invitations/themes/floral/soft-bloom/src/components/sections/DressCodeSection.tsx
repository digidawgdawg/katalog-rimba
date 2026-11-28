"use client";

import type { CSSProperties } from "react";
import TopFrame from "@/components/shared/TopFrame";
import SectionDecor from "@/components/shared/SectionDecor";
import BloomStems from "@/components/shared/BloomStems";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";

export default function DressCodeSection({ dressCode }: { dressCode: InvitationConfig["dressCode"] }) {
  const colors = dressCode.colors.filter(color => /^#[a-f\d]{6}$/i.test(color.hex));
  const avoid = dressCode.avoid.filter(item => item.trim());
  if (!dressCode.theme.trim() && !dressCode.description.trim() && !colors.length && !avoid.length) return null;

  return <section id="dresscode" className="snap-section flow-section mood-butter reveal-scope sb-dresscode" style={rhythmVars("dresscode")} aria-labelledby="dresscode-title">
    <div className="soft-wash" />
    <TopFrame opacity={0.85} zIndex={1} />
    <SectionDecor corners={["bl", "br"]} size="clamp(100px, 28vw, 180px)" opacity={0.76} />
    <div className="section-shell">
      <h2 id="dresscode-title" className="sb-dresscode-title">Dress Code</h2>
      <div className="sb-attire-paper">
        <BloomStems className="sb-attire-blooms" />
        {dressCode.theme && <h3 className="sb-attire-theme">{dressCode.theme}</h3>}
        {dressCode.description && <p className="type-body sb-attire-description">{dressCode.description}</p>}
        {colors.length > 0 && <ul className="sb-attire-palette" aria-label="Pilihan warna busana">
          {colors.map((color, index) => <li key={`${color.hex}-${index}`} className="sb-attire-color">
            <span className="sb-attire-swatch" style={{ "--swatch": color.hex } as CSSProperties} aria-hidden="true" />
            <span className="sb-attire-color-name">{color.name || "Warna pilihan"}</span>
          </li>)}
        </ul>}
        {avoid.length > 0 && <div className="sb-attire-avoid">
          <p>Mohon hindari</p>
          <ul>{avoid.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </div>}
        <p className="sb-attire-note">Pilih warna yang paling nyaman untuk Anda. Mari menjadi bagian dari taman kecil di hari bahagia kami.</p>
      </div>
    </div>
  </section>;
}
