"use client";

// Ornamen kastil yang MENYATU di dalam section (absolute, ikut menggulir — bukan
// bingkai fixed): lentera menggantung dari tepi atas, sudut filigri emas di
// bawah, serta opsi obor dinding & panji kerajaan. Semuanya SVG milik tema
// (RoyalOrnaments) — aset webp lamanya tidak pernah ada di CDN.
//
// Gerak dibagi dua lapis, mengikuti pola undangan adat/dongeng yang hidup:
// 1. Masuk (sekali, saat section terlihat & undangan sudah dibuka): lentera
//    turun memantul dari atas, panji terbentang dari tiangnya, obor menyala,
//    filigri menyerong masuk dari sudutnya.
// 2. Diam (terus-menerus): lentera berayun, panji berkibar, api berkedip.
// Seluruh lapisan ditandai data-motion-authored supaya MasterMotionFrame tidak
// menambah entrance generik di atasnya.

import { useRef, type CSSProperties, type ReactNode } from "react";
import { useInView } from "framer-motion";
import GoldCorner from "./GoldCorner";
import { HangingLantern, RoyalPennant, WallTorch } from "./RoyalOrnaments";
import { useOpeningReady } from "./useOpeningReady";

function Ornament({
  enter,
  delay,
  anim,
  dur,
  flip,
  origin = "50% 0%",
  style,
  children,
}: {
  enter: "drop" | "unfurl" | "ignite";
  delay: number;
  anim: string;
  dur: number;
  flip?: boolean;
  origin?: string;
  style: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", transform: flip ? "scaleX(-1)" : undefined, pointerEvents: "none", zIndex: 2, color: "var(--gold-light)", ...style }}>
      <div className={`tw-enter tw-enter-${enter}`} style={{ animationDelay: `${delay}ms`, transformOrigin: origin }}>
        <div
          className="ambient-anim"
          style={{
            transformOrigin: origin,
            animation: `${anim} ${dur}s ease-in-out infinite alternate`,
            filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.4))",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export default function SectionCastleDecor({
  torches = false,
  banners = false,
  corners = true,
}: {
  torches?: boolean;
  banners?: boolean;
  corners?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage, { once: true, margin: "-15% 0px -15% 0px" });
  const opened = useOpeningReady();

  return (
    <div
      ref={stage}
      aria-hidden="true"
      data-motion-authored
      data-tw-decor={inView && opened ? "shown" : "pending"}
      style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 2 }}
    >
      {/* Lentera menggantung dari tepi ATAS section — turun lalu berayun dari pangkal */}
      <Ornament enter="drop" delay={0} anim="sway" dur={5.5}
        style={{ top: 0, left: "3%", width: "clamp(34px, 9vw, 56px)" }}><HangingLantern /></Ornament>
      <Ornament enter="drop" delay={140} anim="swayAlt" dur={6} flip
        style={{ top: 0, right: "3%", width: "clamp(34px, 9vw, 56px)" }}><HangingLantern /></Ornament>

      {/* Panji kerajaan — terbentang dari tiang lalu berkibar (opsional) */}
      {banners && (
        <>
          <Ornament enter="unfurl" delay={260} anim="flutter" dur={4.5}
            style={{ top: 0, left: "17%", width: "clamp(28px, 7.5vw, 46px)" }}><RoyalPennant /></Ornament>
          <Ornament enter="unfurl" delay={380} anim="flutter" dur={5.1} flip
            style={{ top: 0, right: "17%", width: "clamp(28px, 7.5vw, 46px)" }}><RoyalPennant /></Ornament>
        </>
      )}

      {/* Obor dinding — tepi sisi tengah, menyala lalu berkedip (opsional) */}
      {torches && (
        <>
          <Ornament enter="ignite" delay={320} anim="flicker" dur={2.4} origin="50% 30%"
            style={{ top: "46%", left: 2, width: "clamp(26px, 7vw, 42px)" }}><WallTorch /></Ornament>
          <Ornament enter="ignite" delay={440} anim="flicker" dur={2.9} flip origin="50% 30%"
            style={{ top: "46%", right: 2, width: "clamp(26px, 7vw, 42px)" }}><WallTorch /></Ornament>
        </>
      )}

      {/* Filigri emas di sudut bawah — menyerong masuk dari sudutnya */}
      {corners && (
        <>
          <GoldCorner corner="bl" />
          <GoldCorner corner="br" />
        </>
      )}
    </div>
  );
}
