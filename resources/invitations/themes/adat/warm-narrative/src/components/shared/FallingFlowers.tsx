"use client";
import { useDecorationsAllowed } from "../../../../../../_shared/lib/useDecorationsAllowed";

import { useRef } from "react";
import { useInView } from "framer-motion";
import { useInvitationAnimations } from "./MotionProvider";
import { useParallaxContainer } from "./parallax-context";

import { ASSET_BASE as BASE, hideOnError } from "@/lib/assets";

const FLOWERS = [
  `${BASE}/BungaJatuh1.webp`,
  `${BASE}/BungaJatuh2.webp`,
  `${BASE}/BungaJatuh3.webp`,
  `${BASE}/BungaJatuh4.webp`,
  `${BASE}/BungaJatuh5.webp`,
  `${BASE}/BungaJatuh6.webp`,
];

const FALLBACK_PETAL = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 64"><defs><radialGradient id="p"><stop stop-color="#f9e7db"/><stop offset="1" stop-color="#d7a397"/></radialGradient></defs><path d="M23 59C5 43 2 20 13 7c7-8 19-6 25 3 13 19-1 41-15 49Z" fill="url(#p)"/><path d="M23 58c4-18 6-31 1-46" fill="none" stroke="#bf857d" stroke-opacity=".35"/></svg>')}`;

function sr(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export default function FallingFlowers({ count = 20, zIndex = 3 }: { count?: number; zIndex?: number }) {
  // Jeda 20 animasi kelopak saat section pemiliknya di luar viewport — sama
  // seperti .scene-paused di ParallaxScene, loop infinite tak perlu terus
  // membakar frame setelah user scroll melewatinya.
  const wrapRef = useRef<HTMLDivElement>(null);
  const decorations = useDecorationsAllowed();
  const animations = useInvitationAnimations() && decorations;
  const container = useParallaxContainer();
  const inView = useInView(wrapRef, { root: container ?? undefined, margin: "20% 0px 20% 0px" });

  const petals = Array.from({ length: count }, (_, i) => {
    const sway = Math.round(18 + sr(i * 23 + 6) * 42);
    const rotStart = Math.round(sr(i * 11 + 5) * 360);
    const animName = `pf_${i}`;
    return {
      id: i,
      src: FLOWERS[i % FLOWERS.length],
      left: `${(sr(i * 7 + 1) * 92 + 2).toFixed(2)}%`,
      // Small translucent petals keep the names, date and reply controls clear.
      width: Math.round(18 + sr(i * 13 + 2) * 22),
      duration: `${(8 + sr(i * 17 + 3) * 12).toFixed(1)}s`,
      delay: `${-(sr(i * 19 + 4) * 18).toFixed(1)}s`,
      animName,
      // Jatuh sampai 145vh — melewati ujung mask wrapper (140svh), jadi tiap
      // kelopak sudah tak terlihat sebelum loop ulang. Fade-out tidak lagi di
      // keyframe; mask gradient wrapper yang memudarkannya berdasarkan posisi.
      keyframes: `@keyframes ${animName}{0%{transform:translateY(-80px) translateX(0) rotate(${rotStart}deg);opacity:0}8%{opacity:.5}30%{transform:translateY(36vh) translateX(${sway}px) rotate(${rotStart + 110}deg)}60%{transform:translateY(78vh) translateX(${Math.round(-sway * 0.55)}px) rotate(${rotStart + 235}deg)}100%{transform:translateY(145vh) translateX(${Math.round(sway * 0.3)}px) rotate(${rotStart + 360}deg);opacity:.5}}`,
    };
  });

  const css = petals.map((p) => p.keyframes).join("");

  return (
    <div
      ref={wrapRef}
      hidden={!animations}
      aria-hidden="true"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        // 100svh Cover + 40svh pertama section berikutnya: kelopak menyeberangi
        // seam (section pemilik harus TIDAK overflow:hidden), lalu mask
        // memudarkannya berbasis posisi — solid sampai seam (98svh), habis di
        // 140svh. Ubah dua angka gradient ini untuk mengatur jarak fade.
        height: "140svh",
        maskImage: "linear-gradient(to bottom, #000 0, #000 98svh, transparent 140svh)",
        WebkitMaskImage: "linear-gradient(to bottom, #000 0, #000 98svh, transparent 140svh)",
        zIndex,
        pointerEvents: "none",
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />
      {petals.map((p) => (
        <img
          key={p.id}
          src={p.src}
          alt=""
          onError={(event) => {
            if (event.currentTarget.src.startsWith("data:image/svg+xml")) {
              hideOnError(event);
              return;
            }
            event.currentTarget.src = FALLBACK_PETAL;
          }}
          style={{
            position: "absolute",
            top: 0,
            left: p.left,
            width: p.width,
            height: "auto",
            opacity: 0,
            animationName: p.animName,
            animationDuration: p.duration,
            animationDelay: p.delay,
            animationTimingFunction: "linear",
            animationIterationCount: "infinite",
            animationFillMode: "both",
            animationPlayState: animations && inView ? "running" : "paused",
          }}
        />
      ))}
    </div>
  );
}
