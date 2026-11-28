"use client";
import { rhythmVars } from "@/lib/rhythm";
import type { CSSProperties } from "react";
import type { InvitationConfig } from "@/lib/config-types";

export default function DressCodeSection({ dressCode }: { dressCode: InvitationConfig["dressCode"] }) {
  const colors = dressCode.colors.filter(color => color.name.trim() || color.hex.trim());
  const avoid = dressCode.avoid.filter(item => item.trim());
  return <section style={rhythmVars("dresscode")} id="dresscode" className="snap-section flow-section reveal-scope noir-dresscode">
    <div className="section-shell">
      <header className="noir-dresscode-heading" data-noir-reveal="group">
        <p className="noir-dresscode-label">Panduan Busana</p>
        <h2 className="noir-title">{dressCode.theme.trim() || "Dress Code"}</h2>
      </header>
      {dressCode.description.trim() && <p className="noir-dresscode-intro" data-noir-reveal="group" data-noir-step="1">{dressCode.description}</p>}
      {colors.length > 0 && <ul className="noir-swatches" aria-label="Pilihan warna busana">{colors.map((color, index) => {
        const hex = color.hex.trim();
        const valid = /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex);
        return <li key={index} data-noir-reveal="swatch" data-noir-step={index % 4}>
          <span className="noir-swatch-fabric" aria-hidden="true" style={valid ? { "--swatch": hex } as CSSProperties : undefined} />
          <p className="noir-swatch-name">{color.name.trim() || "Pilihan " + (index + 1)}</p>
          {!valid && <p className="noir-swatch-unavailable">Warna belum tersedia</p>}
        </li>;
      })}</ul>}
      {avoid.length > 0 && <aside className="noir-dresscode-avoid" data-noir-reveal="group">
        <p className="noir-dresscode-label">Mohon hindari</p>
        <ul aria-label="Busana yang sebaiknya dihindari">{avoid.map((item, index) => <li key={index}>{item}</li>)}</ul>
      </aside>}
    </div>
  </section>;
}
