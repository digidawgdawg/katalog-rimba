"use client";
import { KencanaHeading, KencanaMotion } from "@/components/shared/KencanaComposition";
import { KencanaCorners, KencanaBand } from "@/components/shared/KencanaArt";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";

export default function TurutMengundangSection({ turutMengundang }: { turutMengundang: NonNullable<InvitationConfig["turutMengundang"]> }) {
  if (!turutMengundang.length) return null;
  return <section id="turut" className="snap-section flow-section ik-section ik-family" style={rhythmVars("turut")}>
    <div className="section-shell"><KencanaMotion>
      <KencanaHeading eyebrow="Dengan segenap kasih">Turut Mengundang</KencanaHeading>
      <p className="ik-intro" data-kencana-reveal="copy">Bersama keluarga dan kerabat, kami menantikan kehadiran serta doa restu Anda.</p>
      <div className="ik-family-panel"><KencanaCorners /><p className="ik-eyebrow" data-kencana-reveal="copy">Keluarga &amp; Kerabat</p>
        <ul>{turutMengundang.map((item, index) => <li key={index} data-kencana-reveal="copy"><h3>{item.name}</h3>{item.note && <p>{item.note}</p>}</li>)}</ul>
        <KencanaBand />
      </div>
    </KencanaMotion></div>
  </section>;
}
