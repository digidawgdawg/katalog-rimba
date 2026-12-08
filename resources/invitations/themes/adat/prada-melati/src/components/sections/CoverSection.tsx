import KelirScene from "@/components/shared/KelirScene";
import RonceanMelati from "@/components/shared/RonceanMelati";
import SceneContent from "@/components/shared/SceneContent";
import GiltDivider from "@/components/shared/GiltDivider";
import Countdown from "@/components/shared/Countdown";
import { kelirFor } from "@/components/shared/sceneKelir";
import type { InvitationConfig } from "@/lib/config-types";
import { Suspense } from "react";
import GuestName from "@/components/GuestName";

export default function CoverSection({
  couple,
  weddingDate,
  title,
}: {
  couple: InvitationConfig["couple"];
  weddingDate: string;
  title?: string;
}) {
  const preset = kelirFor("cover");
  const dateStr = Number.isFinite(new Date(weddingDate).getTime()) ? new Date(weddingDate).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }) : "Tanggal akan diumumkan";

  return (
    // cover-in-scroll: disembunyikan >=1024px (globals.css) — di layar desktop
    // cover sudah ditampilkan statis oleh DesktopCover di panel kiri; dobel di
    // kolom scroll kanan bikin cover "muncul dua kali" (spec revisi).
    <section className="snap-section cover-in-scroll pm-cover">
      <KelirScene preset={preset} kain="KainBadan">
        <RonceanMelati zIndex={3} />
        <SceneContent align="bottom">
          <p data-prada-reveal="copy" className="font-label text-halo text-xs uppercase tracking-[0.3em] text-[var(--text-muted)]">
            {title || "Undangan Pernikahan"}
          </p>
          <h1
            data-prada-reveal="heading"
            className="font-display mt-4 text-[var(--text)]"
            style={{ fontSize: "clamp(34px, 9cqw, 58px)", lineHeight: 1.08, textShadow: "0 2px 20px rgba(0,0,0,0.7)" }}
          >
            {couple.groom.name} &amp; {couple.bride.name}
          </h1>
          <div data-prada-reveal="rule" className="my-4"><GiltDivider /></div>
          <p data-prada-reveal="copy" className="font-body text-halo text-[var(--text-muted)]">{dateStr}</p>
          <div className="mt-6" data-prada-reveal="countdown">
            <Countdown targetDate={weddingDate} />
          </div>
          <div className="mt-6" data-prada-reveal="copy"><p className="font-label" style={{fontSize:10, color:"var(--text-muted)"}}>Kepada Yth.</p><Suspense><GuestName /></Suspense></div>
        </SceneContent>
      </KelirScene>
    </section>
  );
}
