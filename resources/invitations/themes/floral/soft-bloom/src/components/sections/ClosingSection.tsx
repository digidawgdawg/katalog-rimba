"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import FallingFlowers from "@/components/shared/FallingFlowers";
import Butterflies from "@/components/shared/Butterflies";
import SceneBackground from "@/components/shared/SceneBackground";
import FloralDivider from "@/components/shared/FloralDivider";
import FloralTitle from "@/components/shared/FloralTitle";
import FullFrame from "@/components/shared/FullFrame";
import { hideBrokenImage } from "@/lib/image-fallback";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";

export default function ClosingSection({ couple, closing }: { couple: InvitationConfig["couple"]; closing?: InvitationConfig["closing"] }) {
  // Reveal saat scroll dinonaktifkan — konten tampil langsung.
  const fadeUp = {
    hidden: { opacity: 1, y: 0 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <section
      id="closing"
      className="snap-section section-opaque reveal-scope"
      style={rhythmVars("closing")}
    >
      <SceneBackground file="LatarPadang.webp" scrim={0.55} edgeFade />
      <FullFrame opacity={0.95} zIndex={2} />
      <Butterflies count={2} zIndex={4} />

      <FallingFlowers count={10} zIndex={3} />

      {/* .text-scrim: sapuan kertas lembut di belakang teks — kutipan tetap
          terbaca di atas padang bunga tanpa panel kotak yang memotong bingkai. */}
      <div className="section-shell text-scrim">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-15%" }}
          transition={{ delay: 0, duration: 1, ease: "easeOut" }}
        >
          <FloralTitle as="p" glow>{closing?.heading ?? "Terima Kasih"}</FloralTitle>
        </motion.div>

        <motion.h2
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-15%" }}
          transition={{ delay: 0.15, duration: 1, ease: "easeOut" }}
          className="type-display"
        >
          {couple.groom.name}
          <span className="amp-stacked">&amp;</span>
          {couple.bride.name}
        </motion.h2>

        <FloralDivider width="76vw" maxWidth={380} />

        <motion.p
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-15%" }}
          transition={{ delay: 0.4, duration: 1, ease: "easeOut" }}
          className="type-lead"
        >
{closing?.text ?? "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak / Ibu / Saudara/i berkenan hadir untuk memberikan doa restu."}
        </motion.p>

        <motion.p
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-15%" }}
          transition={{ delay: 0.55, duration: 1, ease: "easeOut" }}
          className="type-eyebrow"
        >
          {closing?.source ?? couple.hashtag}
        </motion.p>
      </div>

      <footer className="closing-brand-footer" aria-label="Rimba Digital">
        <Image src="/icon.png" alt="Rimba Digital" width={34} height={34} loading="lazy" onError={hideBrokenImage} />
      </footer>
    </section>
  );
}
