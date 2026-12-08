"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useDecorativeReducedMotion } from "../../../../../../_shared/lib/useInvitationReducedMotion";
import { useOpeningReady } from "./useOpeningReady";

import { asset, hideOnError } from "@/lib/assets";

const STRANDS = [
  { src: asset("RonceanMelatiL"), side: "left" as const, delay: "0s", drop: 0.25 },
  { src: asset("RonceanMelatiR"), side: "right" as const, delay: "-2.4s", drop: 0.4 },
];

export default function RonceanMelati({ zIndex = 3 }: { zIndex?: number }) {
  // Hentikan sway saat pemiliknya di luar viewport — loop infinite tak perlu
  // membakar frame setelah user scroll melewatinya.
  const wrapRef = useRef<HTMLDivElement>(null);
  const inView = useInView(wrapRef, { margin: "20% 0px 20% 0px" });
  const opened = useOpeningReady();
  const reduced = useDecorativeReducedMotion();

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      data-motion-authored
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ zIndex }}
    >
      {STRANDS.map((s) => (
        // Untaian menjuntai turun dari atas kelir saat undangan dibuka (pegas,
        // sedikit memantul seperti bunga yang benar-benar tergantung), baru
        // kemudian bergoyang. Wrapper memegang jatuhnya; <img> memegang goyangnya.
        <motion.div
          key={s.side}
          initial={reduced ? false : { y: "-70%", opacity: 0 }}
          animate={reduced || opened ? { y: "0%", opacity: 1 } : { y: "-70%", opacity: 0 }}
          transition={{ y: { type: "spring", stiffness: 60, damping: 11, delay: s.drop }, opacity: { duration: 0.6, delay: s.drop } }}
          style={{ position: "absolute", top: 0, [s.side]: 0, height: "38vh" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={s.src}
            alt=""
            onError={hideOnError}
            className={`ronce ${inView ? "" : "ronce-paused"}`}
            style={{
              display: "block",
              height: "100%",
              transformOrigin: "top center",
              animationDelay: s.delay,
            }}
          />
        </motion.div>
      ))}
    </div>
  );
}
