"use client";

import { useState } from "react";
import TwilightTitle from "@/components/shared/TwilightTitle";
import RoyalCrest from "@/components/shared/RoyalCrest";
import SectionCastleDecor from "@/components/shared/SectionCastleDecor";
import Stardust from "@/components/shared/Stardust";
import SceneBackground from "@/components/shared/SceneBackground";
import { safeRoyalPhoto } from "@/lib/royal-photo";
import type { InvitationConfig } from "@/lib/config-types";

function StoryPhoto({ src, title }: { src?: string; title: string }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (!src || failed) { return null; }
  return <figure className="twilight-story-photo" data-twilight-reveal="chapter-photo" data-photo-state={loaded ? "ready" : "loading"}>
    <img src={src} alt={title} loading="lazy" decoding="async" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />
  </figure>;
}

export default function LoveStorySection({ loveStory }: { loveStory: NonNullable<InvitationConfig["loveStory"]> }) {
  if (!loveStory.length) { return null; }
  return <section id="lovestory" className="snap-section flow-section reveal-scope twilight-royal-scene twilight-royal-story">
    <SceneBackground scrim={0.56} edgeFade />
    <Stardust count={24} />
    <SectionCastleDecor />
    <div className="twilight-royal-content">
      <header className="twilight-royal-heading" data-twilight-reveal="heading"><RoyalCrest /><TwilightTitle serif>Kisah Kami</TwilightTitle></header>
      <ol className="twilight-story-folio">
        {loveStory.map((chapter, index) => {
          const photo = safeRoyalPhoto(chapter.image);
          return <li className="twilight-story-chapter" key={index} data-side={index % 2 ? "right" : "left"} data-layout={index % 3 === 0 ? "portrait" : index % 3 === 1 ? "landscape" : "window"} data-has-photo={photo ? "true" : "false"}>
            <article>
              <StoryPhoto key={photo || "missing"} src={photo} title={chapter.chapter} />
              <div className="twilight-story-copy" data-twilight-reveal="copy" data-twilight-step="1">
                {chapter.year && <p className="twilight-story-year">{chapter.year}</p>}
                {chapter.chapter && <h3>{chapter.chapter}</h3>}
                <p className="twilight-story-description">{chapter.description}</p>
              </div>
            </article>
          </li>;
        })}
      </ol>
    </div>
  </section>;
}
