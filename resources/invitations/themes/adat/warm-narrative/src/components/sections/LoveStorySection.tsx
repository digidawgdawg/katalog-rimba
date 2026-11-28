"use client";

import ParallaxScene from "@/components/shared/ParallaxScene";
import BotanicalCorners from "@/components/shared/BotanicalCorners";
import type { InvitationConfig } from "@/lib/config-types";
import { imageSource } from "@/lib/image-source";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import { ASSET_BASE as BASE } from "@/lib/assets";

const ROMAN = ["I", "II", "III", "IV", "V", "VI"];

export default function LoveStorySection({ loveStory }: { loveStory: InvitationConfig["loveStory"] }) {
  if (!loveStory.length) { return null; }

  return <section id="lovestory" className="snap-section warm-story" aria-labelledby="warm-story-title">
    <ParallaxScene layers={[{ src: BASE + "/LoveStoryBg.webp", depth: 0.03, zIndex: 0 }]} />
    <div className="paper-overlay" />
    <div className="warm-story-content">
      <header className="warm-story-heading">
        <h2 id="warm-story-title" data-warm-reveal="rise" className="font-display">Kisah Kami</h2>
        <span className="copper-divider" aria-hidden="true" />
      </header>
      <ol className="warm-story-chapters">
        {loveStory.map((chapter, index) => {
          const image = safeUrl(imageSource(chapter.image), true);
          const left = index % 2 === 0;
          return <li key={index} className={left ? "chapter-left" : "chapter-right"}>
            <article className="warm-story-chapter" aria-labelledby={chapter.chapter ? "warm-story-chapter-" + index : undefined}>
              <div className="warm-story-dateline" data-warm-reveal="rise">
                <span className="font-label warm-story-number" aria-hidden="true">{ROMAN[index] ?? index + 1}</span>
                {chapter.year && <p className="font-label warm-story-year">{chapter.year}</p>}
              </div>
              {image && <div className="warm-story-photo" data-warm-reveal={left ? "left" : "right"}>
                <figure className="warm-story-print">
                  <img className="warm-story-image" src={image} alt={chapter.chapter || "Kenangan " + (index + 1)} loading="lazy" decoding="async" />
                  <BotanicalCorners />
                </figure>
              </div>}
              <div className="warm-story-copy" data-warm-reveal={left ? "right" : "left"} data-warm-step="1">
                {chapter.chapter && <h3 id={"warm-story-chapter-" + index} className="font-display">{chapter.chapter}</h3>}
                {chapter.description && <p className="font-body">{chapter.description}</p>}
              </div>
            </article>
          </li>;
        })}
      </ol>
    </div>
  </section>;
}
