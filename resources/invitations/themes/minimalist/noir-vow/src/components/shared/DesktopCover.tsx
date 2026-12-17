"use client";
import { Suspense } from "react";
import VideoBackdrop from "./VideoBackdrop";
import GuestName from "./GuestName";
import type { InvitationConfig } from "@/lib/config-types";

export default function DesktopCover({ couple, weddingDate, coverVideo, title = "Undangan Pernikahan" }: {
  couple: InvitationConfig["couple"]; weddingDate: string; coverVideo?: InvitationConfig["coverVideo"]; title?: string;
}) {
  const date = new Date(weddingDate);
  const label = Number.isFinite(date.getTime()) ? date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "Tanggal akan diumumkan";
  return <aside className="desktop-cover noir-desktop" data-motion-authored>
    <VideoBackdrop video={coverVideo} />
    <div className="noir-desktop-copy">
      <p>{title}</p>
      <h2>{couple.groom.name}<span>&amp;</span>{couple.bride.name}</h2>
      <p>{label}</p>
      <div className="noir-desktop-guest"><p>Kepada Yth.</p><Suspense fallback="Tamu Undangan"><GuestName /></Suspense></div>
    </div>
  </aside>;
}
