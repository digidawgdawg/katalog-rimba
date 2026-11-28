"use client";

import { motion } from "framer-motion";
import { useInvitationReducedMotion } from "../../../../../../_shared/lib/useInvitationReducedMotion";
import TopFrame from "@/components/shared/TopFrame";
import SectionDecor from "@/components/shared/SectionDecor";
import FloralTitle from "@/components/shared/FloralTitle";
import PhotoFrameBlooms from "@/components/shared/PhotoFrameBlooms";
import { hideBrokenImage } from "@/lib/image-fallback";
import { invitationPhoto } from "@/lib/invitation-media";
import type { InvitationConfig } from "@/lib/config-types";

export default function LoveStorySection({ loveStory }: { loveStory: InvitationConfig["loveStory"] }) {
  const reducedMotion = useInvitationReducedMotion();
  return (
    <section id="lovestory" className="snap-section flow-section mood-blush reveal-scope pavilion-story-section" aria-labelledby="pavilion-story-heading">
      <TopFrame maxWidth={440} opacity={0.75} zIndex={1} />
      <SectionDecor corners={["bl", "br"]} size="clamp(90px, 24vw, 150px)" opacity={0.65} />
      <header className="pavilion-section-heading">
        <FloralTitle serif><span id="pavilion-story-heading">Kisah Kami</span></FloralTitle>
        <p>Setiap langkah membawa kami ke hari ini.</p>
      </header>
      <div className="pavilion-story-chapters">
        {loveStory.map((chapter, index) => (
          <motion.article key={`${chapter.chapter}-${index}`} className="pavilion-story-chapter" initial={reducedMotion ? false : { y: 24, opacity: 0.7 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
            <div className="pavilion-story-marker" aria-hidden="true">
              <span />
              {index < loveStory.length - 1 && <motion.i initial={reducedMotion ? false : { scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 1.1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }} />}
            </div>
            <div className="pavilion-story-content">
              <p className="pavilion-story-year">{chapter.year}</p>
              <h3>{chapter.chapter}</h3>
              {chapter.image && <motion.div className="pavilion-story-photo" initial={reducedMotion ? false : { rotate: index % 2 ? 2 : -2, scale: 0.97 }} whileInView={{ rotate: 0, scale: 1 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}>
                <div className="pavilion-photo-window"><img key={chapter.image} src={/^(https?:\/\/|\/)/i.test(chapter.image) ? chapter.image : invitationPhoto(chapter.image)} alt={chapter.chapter} loading="lazy" decoding="async" onError={hideBrokenImage} /></div>
                <PhotoFrameBlooms />
              </motion.div>}
              <motion.p className="pavilion-story-description" initial={reducedMotion ? false : { y: 12 }} whileInView={{ y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}>{chapter.description}</motion.p>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
