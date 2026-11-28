"use client";
import { rhythmVars } from "@/lib/rhythm";
import { useEffect, useRef } from "react";
import type { InvitationConfig } from "@/lib/config-types";

function Countdown({ target }: { target: string }) {
  const root = useRef<HTMLDListElement>(null);
  useEffect(() => {
    const end = new Date(target).getTime();
    const tick = () => {
      const seconds = Math.max(0, Math.floor((end - Date.now()) / 1000));
      const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
      root.current?.querySelectorAll("dd").forEach((cell, index) => { cell.textContent = String(values[index]).padStart(2, "0"); });
    };
    tick(); const timer = setInterval(tick, 1000); return () => clearInterval(timer);
  }, [target]);
  return <dl className="noir-countdown" data-noir-reveal="cover" data-noir-step="3" ref={root}>{["Hari", "Jam", "Menit", "Detik"].map(label => <div key={label}><dd>00</dd><dt>{label}</dt></div>)}</dl>;
}

export default function CoverSection({ couple, weddingDate, title = "Undangan Pernikahan" }: {
  couple: InvitationConfig["couple"]; weddingDate: string; title?: string;
}) {
  const date = new Date(weddingDate), valid = Number.isFinite(date.getTime());
  return <section style={rhythmVars("cover")} id="cover" className="snap-section noir-cover reveal-scope">
    <div className="section-shell noir-cover-content">
      <p data-noir-reveal="cover">{title}</p>
      <h1 data-noir-reveal="cover" data-noir-step="1">{couple.groom.name}<span>&amp;</span>{couple.bride.name}</h1>
      <p data-noir-reveal="cover" data-noir-step="2">{valid ? date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "Tanggal akan diumumkan"}</p>
      {valid && <Countdown target={weddingDate} />}
    </div>
  </section>;
}
