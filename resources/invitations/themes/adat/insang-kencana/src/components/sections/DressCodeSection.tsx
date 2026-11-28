"use client";
import type { CSSProperties } from "react";
import { KencanaHeading, KencanaMotion } from "@/components/shared/KencanaComposition";
import { KencanaCorners, KencanaFabric } from "@/components/shared/KencanaArt";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";

export default function DressCodeSection({ dressCode }: { dressCode: InvitationConfig["dressCode"] }) {
  const colors = dressCode.colors.filter(color => /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(color.hex));
  return <section id="dresscode" className="snap-section flow-section ik-section ik-dress" style={rhythmVars("dresscode")}>
    <div className="section-shell"><KencanaMotion>
      <KencanaHeading eyebrow="Selaras dalam perayaan">Dress Code</KencanaHeading>
      <div className="ik-dress-art" data-kencana-reveal="portrait"><KencanaFabric /></div>
      <div className="ik-dress-copy" data-kencana-reveal="copy">
        <p className="ik-eyebrow">Busana pilihan</p><h3>{dressCode.theme}</h3><p>{dressCode.description}</p>
      </div>
      {colors.length > 0 && <ul className="ik-palette" aria-label="Palet busana" data-kencana-reveal="copy">
        {colors.map((color, index) => <li key={color.hex + index}><span className="ik-fabric-swatch" style={{ "--swatch": color.hex } as CSSProperties} aria-hidden="true" /><span>{color.name}</span></li>)}
      </ul>}
      {dressCode.avoid.length > 0 && <aside className="ik-dress-note" data-kencana-reveal="copy"><KencanaCorners /><p className="ik-eyebrow">Mohon hindari</p><p>{dressCode.avoid.join(" · ")}</p></aside>}
    </KencanaMotion></div>
  </section>;
}
