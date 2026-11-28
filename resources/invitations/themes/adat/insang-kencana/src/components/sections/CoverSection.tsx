"use client";
import { useEffect, useRef } from "react";
import { KencanaMotion } from "@/components/shared/KencanaComposition";
import { KencanaBand, KencanaCorners } from "@/components/shared/KencanaArt";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";

function Countdown({ date }: { date: string }) {
  const root = useRef<HTMLDListElement>(null);
  useEffect(() => {
    const end = new Date(date).getTime();
    if (!Number.isFinite(end)) return;
    const tick = () => {
      const gap = Math.max(0, end - Date.now());
      const values = [Math.floor(gap / 86400000), Math.floor(gap % 86400000 / 3600000), Math.floor(gap % 3600000 / 60000), Math.floor(gap % 60000 / 1000)];
      root.current?.querySelectorAll("dd").forEach((node, index) => { node.textContent = String(values[index]).padStart(2, "0"); });
    };
    tick(); const timer = setInterval(tick, 1000); return () => clearInterval(timer);
  }, [date]);
  return <dl className="ik-countdown" ref={root} aria-label="Hitung mundur pernikahan">{["Hari", "Jam", "Menit", "Detik"].map(label => <div key={label}><dt>{label}</dt><dd>00</dd></div>)}</dl>;
}
export default function CoverSection({ couple, weddingDate, title }: { couple: InvitationConfig["couple"]; weddingDate: string; title?: string }) {
  const date = new Date(weddingDate);
  const valid = Number.isFinite(date.getTime());
  return <section id="cover" className="snap-section flow-section ik-section ik-cover" style={rhythmVars("cover")}>
    <div className="section-shell"><KencanaMotion>
      <div className="ik-cover-seal" data-kencana-reveal="letter"><KencanaCorners /><span>{couple.groom.name.charAt(0)}</span><i>&amp;</i><span>{couple.bride.name.charAt(0)}</span></div>
      <p className="ik-eyebrow" data-kencana-reveal="heading">{title || "Undangan Pernikahan"}</p>
      <h1 className="ik-cover-names" data-kencana-reveal="copy">{couple.groom.name}<span>&amp;</span>{couple.bride.name}</h1>
      <KencanaBand />
      <p className="ik-cover-date" data-kencana-reveal="copy">{valid ? date.toLocaleDateString("id-ID", { weekday:"long", day:"numeric", month:"long", year:"numeric" }) : "Tanggal akan diumumkan"}</p>
      {valid && <div data-kencana-reveal="copy" className="ik-countdown-wrap"><Countdown date={weddingDate} /></div>}
      <p className="ik-scroll-hint" data-kencana-reveal="copy">Gulir untuk menyusuri kisah kami</p>
    </KencanaMotion></div>
  </section>;
}
