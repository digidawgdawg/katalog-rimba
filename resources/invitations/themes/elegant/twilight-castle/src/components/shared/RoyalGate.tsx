"use client";

import { useContext, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { SlideScrollContext } from "../../../../../../_shared/components/SlideshowEngine";
import { useThemeReducedMotion } from "./MotionProvider";
import { asset } from "@/lib/assets";
import { hideBrokenImage } from "@/lib/image-fallback";
import RoyalCrest from "./RoyalCrest";
import RoyalWorld from "./RoyalWorld";
import SkyMagic from "./SkyMagic";
import Stardust from "./Stardust";
import type { InvitationConfig } from "@/lib/config-types";

// Gerbang kerajaan: dua lapis foto. Saat scroll, lapisan DEPAN (ruang gelap
// berjendela bulat berlubang) mem-scale lebih cepat dari lapisan BELAKANG
// (dunia istana) lalu memudar → ilusi "terbang menembus jendela masuk ke
// kerajaan". Meniru mekanisme referensi (GSAP) tapi dengan Framer Motion.
//
// Saat "Buka Undangan" ditekan, adegan ini "fajar": dunia istana menyala dari
// remang sambil kamera mundur pelan, gerbang merapat, lalu mahkota, judul,
// nama mempelai (tajam dari kabut cahaya), tanggal, dan isyarat gulir muncul
// bergiliran. Semua murni CSS (.tw-gate-*) yang ditahan selama
// html[data-rimba-opening=closed] — tanpa hook, jadi gerbang tetap fungsi murni.
export default function RoyalGate({
  couple,
  weddingDate,
  title,
  master = false,
}: {
  couple: InvitationConfig["couple"];
  weddingDate: string;
  title?: string;
  master?: boolean;
}) {
  const reduce = useThemeReducedMotion();
  const scrollContainer = useContext(SlideScrollContext);
  const spacerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: spacerRef,
    container: master ? scrollContainer ?? undefined : undefined,
    offset: ["start start", "end end"],
  });

  // Lapisan belakang: mendekat perlahan. Depan: melesat keluar lalu lenyap.
  const worldScale = useTransform(scrollYProgress, [0, 1], [1, 1.2]);
  const frontScale = useTransform(scrollYProgress, [0, 1], [1, 3.6]);
  const frontOpacity = useTransform(scrollYProgress, [0, 0.62, 1], [1, 1, 0]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.4], [1, 0]);
  const bridgeOpacity = useTransform(scrollYProgress, [0.45, 1], [0, 1]);

  // Reduced-motion: langsung state "sudah masuk" (depan hilang, dunia penuh),
  // spacer dipendekkan agar tak ada runway scroll kosong.
  const spacerHeight = master ? (reduce ? "100cqh" : "220cqh") : (reduce ? "100dvh" : "220vh");

  // weddingDate = ISO mentah (mis. "2026-12-12T08:00:00") → format Indonesia.
  const dateStr = Number.isFinite(new Date(weddingDate).getTime()) ? new Date(weddingDate).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }) : "Tanggal akan diumumkan";

  return (
    <section id="cover" className="twilight-royal-gate" ref={spacerRef} style={{ position: "relative", height: spacerHeight }}>
      <div className="twilight-gate-stage" data-motion-authored style={{ position: "sticky", top: 0, height: master ? "100cqh" : "100dvh", overflow: "hidden" }}>
        {/* Lapisan belakang: dunia istana */}
        <motion.div style={{ position: "absolute", inset: 0, scale: reduce ? 1 : worldScale }}>
          {/* Fallback dasar bila foto belum ada */}
          <div className="twilight-sky" style={{ position: "absolute", inset: 0 }} />
          <RoyalWorld/>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset("DuniaIstana.webp")}
            alt=""
            onError={hideBrokenImage}
            className="tw-gate-world-img"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
          />
          {/* Lentera terbang & bintang jatuh di langit istana — terlihat lewat
              lengkung gerbang, lalu memenuhi layar saat tamu "masuk". */}
          <SkyMagic lanterns={6} stars={3} zIndex={1} />
        </motion.div>

        {/* Lapisan depan: ruang gelap + jendela bulat berlubang */}
        {!reduce && (
          <motion.div style={{ position: "absolute", inset: 0, scale: frontScale, opacity: frontOpacity }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={asset("GerbangDepan.webp")}
              alt=""
              onError={hideBrokenImage}
              className="tw-gate-front-img"
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
            />
          </motion.div>
        )}
        <motion.div className="twilight-gate-bridge" aria-hidden="true" style={{opacity:reduce?1:bridgeOpacity}}/>
        <Stardust count={18} zIndex={2} />

        {/* Nama mempelai + isyarat scroll */}
        <motion.div
          style={{
            position: "absolute",
            inset: 0,
            opacity: reduce ? 1 : textOpacity,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            zIndex: 3,
            pointerEvents: "none",
            padding: "0 24px",
          }}
        >
          {/* Selubung cahaya bulan: gerbang berwarna terang, nama emas butuh
              alas gelap lembut agar terbaca — memudar bersama teks saat masuk. */}
          <span className="tw-gate-veil" aria-hidden="true" />
          <div className="tw-gate-seq tw-gate-crest-in"><div className="twilight-gate-crest ambient-anim"><RoyalCrest /></div></div>
          <p className="font-body tw-gate-seq tw-gate-kicker" style={{ color: "var(--star)", letterSpacing: "0.3em", textTransform: "uppercase", fontSize: 12 }}>
            {title ?? "The Wedding Of"}
          </p>
          <h1
            className="font-display tw-gate-names"
            style={{ color: "var(--gold-light)", fontSize: "clamp(40px, 12vw, 84px)", fontWeight: 500, lineHeight: 1.05, margin: "12px 0" }}
          >
            <span className="tw-gate-seq tw-gate-name">{couple.groom.name}</span>{" "}
            <span className="tw-gate-seq tw-gate-amp">&amp;</span>{" "}
            <span className="tw-gate-seq tw-gate-name tw-gate-name-second">{couple.bride.name}</span>
          </h1>
          <p className="font-script tw-gate-seq tw-gate-date" style={{ color: "var(--text-muted)", fontSize: 17, fontWeight: 500, letterSpacing: "0.02em" }}>{dateStr}</p>
          {!reduce && (
            <motion.p
              className="font-body tw-gate-hint"
              style={{ color: "var(--text-muted)", fontSize: 11, letterSpacing: "0.2em", marginTop: 28 }}
              animate={{ opacity: [0.3, 0.8, 0.3] }}
              transition={{ duration: 2.4, repeat: Infinity }}
            >
              gulir untuk masuk ↓
            </motion.p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
