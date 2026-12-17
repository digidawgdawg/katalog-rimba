"use client";

// Ornamen sudut bunga liar yang bergoyang halus terus-menerus (ambient).
// Membuat tiap section terbingkai & "hidup", bukan sekadar kolom teks.

import { asset } from "@/lib/assets";
import { hideBrokenImage } from "@/lib/image-fallback";

type Corner = "tl" | "tr" | "bl" | "br";

const MIRROR: Record<Corner, string> = {
  tl: "none",
  tr: "scaleX(-1)",
  bl: "scaleY(-1)",
  br: "scale(-1, -1)",
};

const ORIGIN: Record<Corner, string> = {
  tl: "top left",
  tr: "top right",
  bl: "bottom left",
  br: "bottom right",
};

const POS: Record<Corner, React.CSSProperties> = {
  tl: { top: 0, left: 0 },
  tr: { top: 0, right: 0 },
  bl: { bottom: 0, left: 0 },
  br: { bottom: 0, right: 0 },
};

// Durasi bervariasi (3–6 dtk) supaya tiap sudut bergoyang tak serempak — organik.
const DUR = [6, 4.4, 5.4, 4.8];

export default function SectionDecor({
  corners = ["tl", "br"],
  file = "SudutBunga.webp",
  size = "clamp(138px, 38vw, 260px)",
  opacity = 1,
  zIndex = 1,
}: {
  corners?: Corner[];
  file?: string;
  size?: string;
  opacity?: number;
  zIndex?: number;
}) {
  return (
    <>
      {corners.map((c, i) => {
        // Sudut bawah memakai buket yang tumbuh dari tanah (SudutBawah), hanya
        // dicerminkan kiri-kanan. Membalik rangkaian sudut-atas secara vertikal
        // membuat kelopaknya menggantung terbalik di dasar section.
        const isBottom = c === "bl" || c === "br";
        const src = isBottom && file.startsWith("SudutBunga") ? "SudutBawah.webp" : file;
        const mirror = src === "SudutBawah.webp" ? (c === "br" ? "scaleX(-1)" : "none") : MIRROR[c];
        return (
        <div
          key={c}
          aria-hidden="true"
          data-enter={c}
          style={{
            position: "absolute",
            ...POS[c],
            width: size,
            transformOrigin: ORIGIN[c],
            pointerEvents: "none",
            zIndex,
          }}
        >
          <div data-scene-parallax="corner"><div data-scene-decor={c}><div style={{ transform: mirror }}>
          <img loading="lazy" decoding="async"
            src={asset(src)}
            alt=""
            onError={hideBrokenImage}
            className="ambient-anim"
            style={{
              display: "block",
              width: "100%",
              height: "auto",
              opacity,
              // Pivot di pangkal (sudut tempat rangkaian menempel) → ujung bunga
              // bergoyang seperti tertiup angin, pangkalnya diam.
              transformOrigin: src === "SudutBawah.webp" ? "50% 100%" : "top left",
              // Lukisan buket terpotong rata di dasarnya; larutkan pangkalnya ke
              // kabut supaya tumbuh dari tanah, bukan berhenti di garis lurus.
              ...(src === "SudutBawah.webp" ? { maskImage: "linear-gradient(to bottom, #000 72%, transparent 98%)", WebkitMaskImage: "linear-gradient(to bottom, #000 72%, transparent 98%)" } : {}),
              animation: `${i % 2 ? "swayAlt" : "sway"} ${DUR[i % DUR.length]}s ease-in-out ${(i * 0.5).toFixed(1)}s infinite alternate`,
            }}
          />
          </div></div></div>
        </div>
        );
      })}
    </>
  );
}
