"use client";
import { Suspense } from "react";
import VideoBackdrop from "./VideoBackdrop";
import GuestName from "./GuestName";
import type { InvitationConfig } from "@/lib/config-types";

export default function DesktopCover({ couple, weddingDate, coverVideo, poster, title = "Undangan Pernikahan" }: {
  couple: InvitationConfig["couple"]; weddingDate: string; coverVideo?: InvitationConfig["coverVideo"]; poster?: string; title?: string;
}) {
  const date = new Date(weddingDate);
  const label = Number.isFinite(date.getTime()) ? date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "Tanggal akan diumumkan";
  return <aside className="desktop-cover noir-desktop">
    <VideoBackdrop video={coverVideo} poster={poster} />
    <div className="noir-desktop-copy">
      <p>{title}</p>
      <h2>{couple.groom.name}<span>&amp;</span>{couple.bride.name}</h2>
      <p>{label}</p>
      <div className="noir-desktop-guest"><p>Kepada Yth.</p><Suspense fallback="Tamu Undangan"><GuestName /></Suspense></div>
    </div>
  </aside>;
}
