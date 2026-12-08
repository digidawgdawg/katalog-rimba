// Ornamen kastil digambar sebagai SVG di dalam tema. Aset webp lamanya
// (LenteraGantung, PanjiKerajaan, OborDinding, SudutEmas, LenteraTerbang,
// BintangJatuh) tidak tersedia di CDN — semuanya 404 dan disembunyikan, jadi
// lapisan ornamen yang seharusnya menghidupkan halaman tidak pernah tampil.
// Garis emas memakai currentColor (diisi --gold-light oleh pemakai); cahaya
// hangat memakai warna tetap supaya tetap berpendar di palet pelanggan mana pun.

import { useId } from "react";

/** Lentera kastil tergantung rantai; badan kacanya berpendar. */
export function HangingLantern() {
  const glow = `tw${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return <svg className="tw-ornament" viewBox="0 0 60 170" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id={glow} cx="50%" cy="55%" r="55%">
        <stop offset="0" stopColor="#FFE3A3" stopOpacity=".95" />
        <stop offset=".45" stopColor="#F2B65A" stopOpacity=".55" />
        <stop offset="1" stopColor="#F2B65A" stopOpacity="0" />
      </radialGradient>
    </defs>
    <path d="M30 0v62" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 3" />
    <circle cx="30" cy="66" r="4" stroke="currentColor" strokeWidth="1.4" />
    <circle className="tw-lantern-halo" cx="30" cy="112" r="34" fill={`url(#${glow})`} />
    <path d="M18 80h24l-4-10H22Z" fill="currentColor" fillOpacity=".85" />
    <path d="M19 80h22l4 18-4 30H19l-4-30Z" fill="#2A1F45" fillOpacity=".55" stroke="currentColor" strokeWidth="1.3" />
    <path d="M30 80v48M19 80l-4 18 4 30m22-48 4 18-4 30" stroke="currentColor" strokeWidth=".9" strokeOpacity=".7" />
    <path className="tw-lantern-flame" d="M30 96c5 7 5 13 0 17-5-4-5-10 0-17Z" fill="#FFE3A3" />
    <path d="M17 128h26l-5 8H22Z" fill="currentColor" fillOpacity=".85" />
    <path d="M30 136v10m-4 0h8l-4 8Z" stroke="currentColor" strokeWidth="1.2" fill="currentColor" fillOpacity=".6" />
  </svg>;
}

/** Panji kerajaan berekor walet dengan lambang mahkota kecil. */
export function RoyalPennant() {
  return <svg className="tw-ornament" viewBox="0 0 50 150" fill="none" aria-hidden="true">
    <path d="M4 6h42" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <circle cx="4" cy="6" r="3" fill="currentColor" /><circle cx="46" cy="6" r="3" fill="currentColor" />
    <path d="M8 8h34v126l-17-18-17 18Z" fill="#3B2A63" stroke="currentColor" strokeWidth="1.3" />
    <path d="M12 12h26v112l-13-13-13 13Z" stroke="currentColor" strokeOpacity=".45" strokeWidth=".8" />
    <path d="m16 58 4-12 5 7 5-7 4 12Z" fill="currentColor" fillOpacity=".9" />
    <path d="M16 62h18" stroke="currentColor" strokeWidth="1.2" />
    <circle cx="25" cy="80" r="2.5" fill="currentColor" />
  </svg>;
}

/** Obor dinding: penyangga emas dan api yang berkedip. */
export function WallTorch() {
  const glow = `tw${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return <svg className="tw-ornament" viewBox="0 0 50 120" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id={glow} cx="50%" cy="40%" r="50%">
        <stop offset="0" stopColor="#FFD58A" stopOpacity=".8" />
        <stop offset="1" stopColor="#FFD58A" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle className="tw-torch-halo" cx="25" cy="30" r="25" fill={`url(#${glow})`} />
    <g className="tw-torch-flame">
      <path d="M25 8c9 11 10 22 0 30-10-8-9-19 0-30Z" fill="#F2A54A" />
      <path d="M25 18c5 6 5 12 0 17-5-5-5-11 0-17Z" fill="#FFF0C2" />
    </g>
    <path d="M14 38h22l-4 10H18Z" fill="currentColor" />
    <path d="M22 48h6l-1 40h-4Z" fill="currentColor" fillOpacity=".8" />
    <path d="M10 92h30M25 88v24M14 112h22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>;
}

/** Filigri sudut kiri-atas; sudut lain dicermin oleh pemakai. */
export function GoldFiligree() {
  return <svg className="tw-ornament" viewBox="0 0 160 160" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
    <path d="M6 154V6h148" strokeWidth="1.6" />
    <path d="M16 140V16h124" strokeWidth=".8" strokeOpacity=".6" />
    <path d="M16 70c18 0 30-12 30-30 0-14-10-22-20-18-9 4-7 17 2 17" strokeWidth="1.3" />
    <path d="M70 16c0 18-12 30-30 30" strokeWidth="1.3" />
    <path d="M16 104c10-4 14-14 10-22m78-66c-4 10-14 14-22 10" strokeWidth="1.1" strokeOpacity=".8" />
    <path d="m40 40 8-8 8 8-8 8Z" fill="currentColor" fillOpacity=".85" strokeWidth=".8" />
    <circle cx="16" cy="118" r="2.5" fill="currentColor" stroke="none" />
    <circle cx="118" cy="16" r="2.5" fill="currentColor" stroke="none" />
    <path d="M6 6l14 14" strokeWidth="1.2" />
  </svg>;
}

/** Lentera kertas yang diterbangkan ke langit senja. */
export function SkyLantern() {
  const glow = `tw${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return <svg className="tw-ornament" viewBox="0 0 40 54" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={glow} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFC977" />
        <stop offset="1" stopColor="#E7793A" />
      </linearGradient>
    </defs>
    <path d="M8 4h24l6 36H2Z" fill={`url(#${glow})`} />
    <path d="M8 4h24l6 36H2Z" fill="#FFF3CF" fillOpacity=".35" />
    <path d="M14 4 12 40m14-36 2 36" stroke="#B5552A" strokeOpacity=".35" />
    <ellipse cx="20" cy="44" rx="6" ry="3" fill="#FFF3CF" />
  </svg>;
}
