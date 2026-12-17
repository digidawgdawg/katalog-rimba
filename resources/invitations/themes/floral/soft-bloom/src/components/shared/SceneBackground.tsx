"use client";

// Latar lukisan padang bunga (full-bleed) + scrim putih transparan supaya teks
// tetap terbaca. Fallback aman kalau gambar belum ada.

import { asset } from "@/lib/assets";
import { hideBrokenImage } from "@/lib/image-fallback";

export default function SceneBackground({
  file = "LatarPadang.webp",
  scrim = 0.5,
  edgeFade = false,
}: {
  file?: string;
  scrim?: number;
  // Larutkan tepi atas & bawah ke warna kertas → section painterly di tengah
  // dokumen tetap menyambung dengan section tetangga (tak ada potongan garis).
  edgeFade?: boolean;
}) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", inset: 0, zIndex: 0, overflow: "hidden", pointerEvents: "none" }}>
      <div className="sb-scene-depth" data-scene-parallax="background">
      <img
        data-scene-decor="landscape"
        src={asset(file)}
        alt=""
        onError={hideBrokenImage}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
      />
      </div>
      {/* Scrim: lebih tebal di atas (area teks), menipis ke bawah (padang terlihat) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(to bottom,
            color-mix(in srgb, var(--bg) ${Math.round(Math.min(scrim + 0.18, 0.92) * 100)}%, transparent) 0%,
            color-mix(in srgb, var(--bg) ${Math.round(scrim * 100)}%, transparent) 42%,
            color-mix(in srgb, var(--bg) ${Math.round(Math.max(scrim - 0.18, 0) * 100)}%, transparent) 100%)`,
        }}
      />
      {edgeFade && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(to bottom,
              var(--bg) 0%, var(--paper-clear) 16%,
              var(--paper-clear) 84%, var(--bg) 100%)`,
          }}
        />
      )}
    </div>
  );
}
