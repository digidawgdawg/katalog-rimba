"use client";

import TopFrame from "@/components/shared/TopFrame";
import SectionDecor from "@/components/shared/SectionDecor";
import FloralTitle from "@/components/shared/FloralTitle";
import FloralDivider from "@/components/shared/FloralDivider";
import { asset } from "@/lib/assets";
import { hideBrokenImage, hideBrokenImageContainer } from "@/lib/image-fallback";
import { invitationPhoto } from "@/lib/invitation-media";
import { rhythmVars } from "@/lib/rhythm";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import type { InvitationConfig } from "@/lib/config-types";

export default function LoveStorySection({ loveStory }: { loveStory: NonNullable<InvitationConfig["loveStory"]> }) {
  if (!loveStory.length) return null;

  return <section id="lovestory" className="snap-section flow-section mood-blush reveal-scope sb-story-section" style={rhythmVars("lovestory")} aria-labelledby="sb-story-heading">
    <div className="soft-wash" aria-hidden="true" />
    <TopFrame opacity={0.78} zIndex={1} />
    <SectionDecor corners={["bl", "br"]} size="clamp(100px, 27vw, 180px)" opacity={0.65} />
    <div className="section-shell">
      <p className="type-eyebrow">Perjalanan cinta</p>
      <FloralTitle serif><span id="sb-story-heading">Kisah Kami</span></FloralTitle>
      <p className="sb-section-intro">Dari sebuah pertemuan, menuju satu tujuan.</p>
      <FloralDivider maxWidth={210} />
      <ol className="sb-story-timeline">
        {loveStory.map((chapter, index) => {
          const image = chapter.image?.trim();
          const photo = image ? safeUrl(/^([a-z][a-z\d+.-]*:|\/)/i.test(image) ? image : invitationPhoto(image), true) : "";
          return <li key={index} className="sb-story-chapter" data-story-chapter={index}>
            <span className="sb-story-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <article className="sb-story-entry">
              <header>
                {chapter.year && <p className="sb-story-year">{chapter.year}</p>}
                <h3>{chapter.chapter}</h3>
              </header>
              {photo && <figure className="sb-story-photo">
                <img className="sb-story-image" src={photo} alt={chapter.chapter} loading="lazy" decoding="async" onError={hideBrokenImageContainer} />
                <img className="sb-story-sprig" src={asset("SudutBunga2.webp")} alt="" aria-hidden="true" loading="lazy" onError={hideBrokenImage} />
              </figure>}
              <p className="sb-story-copy">{chapter.description}</p>
            </article>
          </li>;
        })}
      </ol>
      <FloralDivider maxWidth={180} />
    </div>
  </section>;
}
