"use client";
import { KencanaHeading, KencanaMotion } from "@/components/shared/KencanaComposition";
import { KencanaBand } from "@/components/shared/KencanaArt";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig, RundownItem } from "@/lib/config-types";

function Timeline({ title, items, number }: { title: string; items: RundownItem[]; number: string }) {
  if (!items.length) return null;
  return <div className="ik-program">
    <header className="ik-program-title" data-kencana-reveal="heading"><span aria-hidden="true">{number}</span><h3>{title}</h3></header>
    <ol className="ik-program-list">{items.map((item, index) => <li key={index} data-kencana-reveal="copy">
      <p className="ik-program-time">{item.time}</p><p>{item.title}</p>
    </li>)}</ol>
  </div>;
}
export default function RundownSection({ rundown }: { rundown: NonNullable<InvitationConfig["rundown"]> }) {
  if (!rundown.akad.length && !rundown.resepsi.length) return null;
  return <section id="rundown" className="snap-section flow-section ik-section ik-rundown" style={rhythmVars("rundown")}>
    <div className="section-shell"><KencanaMotion>
      <KencanaHeading eyebrow="Setiap momen, penuh makna">Susunan Acara</KencanaHeading>
      <Timeline title="Akad Nikah" number="01" items={rundown.akad} />
      <Timeline title="Resepsi" number="02" items={rundown.resepsi} />
      <KencanaBand />
    </KencanaMotion></div>
  </section>;
}
