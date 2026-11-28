"use client";

// Bingkai lengkung botani (BingkaiAtas) di puncak section — seperti gerbang taman.
// Bergoyang sangat halus dari puncak. Fallback aman.

import { asset } from "@/lib/assets";
import { hideBrokenImage } from "@/lib/image-fallback";
import BloomStems from "./BloomStems";

export default function TopFrame({
  file = "BingkaiAtas.webp",
  opacity = 1,
  maxWidth = "var(--frame-max)",
  zIndex = 2,
}: {
  file?: string;
  opacity?: number;
  /** Bawaan: token --frame-max yang disuntik rhythmVars() di <section>. Rumus
   *  zona aman atas (--section-pad-top) membaca token yang SAMA, jadi lebar
   *  bingkai dan ruang yang disediakan untuknya tak bisa lagi melenceng
   *  sendiri-sendiri. Isi manual hanya bila memang ingin memutus ikatan itu. */
  maxWidth?: number | string;
  zIndex?: number;
}) {
  if (file === "BingkaiAtas.webp") {
    return <BloomStems arrangement="crown" style={{ position: "absolute", top: 0, left: 0, right: 0, marginInline: "auto", width: "100%", maxWidth, opacity, zIndex }} />;
  }
  return (
    <div
      aria-hidden="true"
      data-enter="top"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        margin: "0 auto",
        width: "100%",
        maxWidth,
        pointerEvents: "none",
        zIndex,
      }}
    >
      <div data-scene-parallax="arch"><div data-scene-decor="arch">
      <img
        src={asset(file)}
        alt=""
        onError={hideBrokenImage}
        className="ambient-anim"
        style={{
          display: "block",
          width: "100%",
          height: "auto",
          opacity,
          transformOrigin: "50% 0",
          animation: "swayFrame 9s ease-in-out infinite alternate",
        }}
      />
      </div></div>
    </div>
  );
}
