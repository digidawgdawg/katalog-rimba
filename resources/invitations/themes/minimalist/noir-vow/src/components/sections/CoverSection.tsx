"use client";
import { rhythmVars } from "@/lib/rhythm";
import { useEffect, useRef } from "react";
import VideoBackdrop from "@/components/shared/VideoBackdrop";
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
  return <dl className="noir-countdown" ref={root}>{["Hari", "Jam", "Menit", "Detik"].map(label => <div key={label}><dd>00</dd><dt>{label}</dt></div>)}</dl>;
}

/**
 * Layar pembuka sesudah "Buka Undangan": video pasangan berjalan sebagai latar
 * penuh (hitam-putih, berulang, tanpa suara), nama & hitung mundur duduk di
 * bawah di atas gradasi gelap. Foto sampul berjaga di belakang video.
 */
export default function CoverSection({ couple, weddingDate, coverVideo, poster, title = "Undangan Pernikahan" }: {
  couple: InvitationConfig["couple"]; weddingDate: string; coverVideo?: InvitationConfig["coverVideo"]; poster?: string; title?: string;
}) {
  const date = new Date(weddingDate), valid = Number.isFinite(date.getTime());
  return <section style={rhythmVars("cover")} id="cover" className="snap-section noir-cover" data-motion-authored>
    <div className="noir-cover-layout">
      <VideoBackdrop video={coverVideo} poster={poster} framed />
      <header className="noir-cover-title">
        <h1><span>{couple.groom.name}</span>{" "}<em>&amp;</em>{" "}<span>{couple.bride.name}</span></h1>
        <div className="noir-cover-meta">
          <p>{title}</p>
          {valid
            ? <time dateTime={date.toISOString()}>{date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</time>
            : <p>Tanggal akan diumumkan</p>}
        </div>
      </header>
      {valid && <div className="noir-cover-enter noir-cover-enter-late"><Countdown target={weddingDate} /></div>}
    </div>
  </section>;
}
