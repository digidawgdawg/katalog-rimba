import type { CSSProperties } from "react";
import { PradaHeading, PradaPanel } from "@/components/shared/PradaComposition";
import type { InvitationConfig } from "@/lib/config-types";

export default function DressCodeSection({ dressCode }: { dressCode: InvitationConfig["dressCode"] }) {
  const colors = dressCode.colors.filter(color => color.name.trim() || color.hex.trim());
  const avoid = dressCode.avoid.filter(item => item.trim());

  return <PradaPanel id="dresscode">
    <PradaHeading eyebrow="Panduan Busana" title={dressCode.theme.trim() || "Dress Code"} />
    {dressCode.description.trim() && <p className="pm-intro" data-prada-reveal="copy">{dressCode.description}</p>}
    {colors.length > 0 && <div className="pm-dresscode-palette" data-prada-reveal="welcome">
      <p className="pm-dresscode-label">Pilihan warna</p>
      <ul className="pm-dresscode-colours" aria-label="Pilihan warna busana">
        {colors.map((color, index) => {
          const hex = color.hex.trim();
          const valid = /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex);
          return <li key={index} className="pm-dresscode-colour">
            <span className="pm-fabric" aria-hidden="true" style={valid ? { "--pm-fabric": hex } as CSSProperties : undefined} />
            <span className="pm-dresscode-name">{color.name.trim() || "Pilihan " + (index + 1)}</span>
            {!valid && <span className="pm-dresscode-unavailable">Warna belum tersedia</span>}
          </li>;
        })}
      </ul>
    </div>}
    {avoid.length > 0 && <div className="pm-dresscode-avoid" data-prada-reveal="copy">
      <p className="pm-dresscode-label">Hindari</p>
      <ul aria-label="Busana yang sebaiknya dihindari">{avoid.map((item, index) => <li key={index}>{item}</li>)}</ul>
    </div>}
  </PradaPanel>;
}
