"use client";

// Jahitan antar-section: karangan bunga (GarlandBunga) yang menumpuk di batas dua
// section — separuh di bawah section atas, separuh di atas section berikutnya —
// jadi bunga seolah tumbuh menyambung, tidak terpotong garis lurus.
// Dua lapis supaya batas tertutup SELEBAR kolom (bukan hanya tengah):
//   1. Pita feather CSS full-width → melarutkan beda warna latar tepat di garis batas.
//   2. Garland selebar kolom penuh di atasnya.
// Dulu ada kluster SudutBunga di tepi kiri/kanan, tapi asset itu komposisi sudut
// KIRI-ATAS — dipakai di kanan jadi mirror yang terlihat janggal, dan offset
// negatifnya meluber keluar kolom di desktop (feedback owner 2026-07-06) → dihapus.
// Dirender DI ANTARA section (di luar overflow:hidden) supaya tidak terklip.
// Fallback aman: kalau file tak ada, garland disembunyikan (tanpa error).

import { asset } from "@/lib/assets";
import { hideBrokenImage } from "@/lib/image-fallback";

// Karangan penuh (GarlandBunga) hanya jadi "gerbang" di jahitan pertama dan
// terakhir. Dulu ia dipakai di dua dari tiga jahitan: 12 gundukan bunga kuning
// yang sama menumpuk di atas sudut bawah section dan TopFrame section berikut,
// jadi tiap batas terlihat sesak lalu disusul kertas kosong. Di antaranya cukup
// ranting tipis (PembatasBunga) yang memberi napas, seperti taman pastel
// referensi katsudoto yang bunganya tumbuh dari tepi, bukan ditumpuk di tengah.
const GATE = { file: "GarlandBunga.webp", flip: false, anim: "swayFrame", dur: 8.5, width: "100%", feather: 96 };
const SPRIGS = [
  { file: "PembatasBunga.webp", flip: false, anim: "swayFrame", dur: 7.5, width: "74%", feather: 56 },
  { file: "PembatasBunga.webp", flip: true, anim: "sway", dur: 8.5, width: "62%", feather: 56 },
];

export default function SectionSeam({ index = 0, total = 0, zIndex = 6, to = "greeting" }: { index?: number; total?: number; zIndex?: number; to?: string }) {
  const isGate = index === 0 || (total > 2 && index === total - 1);
  const v = isGate ? GATE : SPRIGS[index % SPRIGS.length];
  return (
    <div
      aria-hidden="true"
      className="reveal-scope"
      data-next-scene={to}
      style={{ position: "relative", height: 0, zIndex, pointerEvents: "none" }}
    >
      {/* Pita feather: sapuan kertas lembut selebar kolom, pekat tepat di garis
          batas lalu memudar ke dua arah → beda warna latar section larut duluan,
          garland di atasnya tinggal mempermanis. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: v.feather,
          transform: "translateY(-50%)",
          background: `linear-gradient(to bottom,
            var(--paper-clear) 0%,
            var(--paper) 40%,
            var(--paper) 60%,
            var(--paper-clear) 100%)`,
        }}
      />

      {/* Garland selebar kolom — menyentuh kedua tepi tanpa meluber keluar */}
      <div
        data-enter="soft"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          transform: "translateY(-50%)",
          width: v.width,
          margin: "0 auto",
        }}
      >
        <div data-scene-decor="garland"><div style={{ transform: v.flip ? "scaleX(-1)" : undefined }}><img loading="lazy" decoding="async"
          src={asset(v.file)}
          alt=""
          onError={hideBrokenImage}
          className="ambient-anim"
          style={{
            display: "block",
            width: "100%",
            height: "auto",
            transformOrigin: "50% 50%",
            animation: `${v.anim} ${v.dur}s ease-in-out infinite alternate`,
            filter: isGate ? "var(--drop-md) saturate(.8) brightness(1.03)" : "var(--drop-md)",
          }}
        /></div></div>
      </div>
    </div>
  );
}
