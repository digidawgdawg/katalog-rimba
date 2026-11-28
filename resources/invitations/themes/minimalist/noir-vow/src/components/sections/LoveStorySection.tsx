"use client";
import { rhythmVars } from "@/lib/rhythm";
import { hideBrokenImageContainer } from "@/lib/image-fallback";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import type { InvitationConfig } from "@/lib/config-types";

export default function LoveStorySection({ loveStory }: { loveStory: NonNullable<InvitationConfig["loveStory"]> }) {
  if (!loveStory.length) { return null; }
  return <section style={rhythmVars("lovestory")} id="lovestory" className="snap-section flow-section reveal-scope noir-story">
    <div className="section-shell"><h2 data-noir-reveal="rise" className="noir-title">Kisah Kami</h2>
      <ol className="noir-chapters">{loveStory.map((chapter, index) => {
        const image = safeUrl(chapter.image, true);
        return <li key={index}><article>
          {image && <div key={image} className="noir-story-photo" data-noir-reveal="chapter"><img key={image} src={image} alt={chapter.chapter} loading="lazy" decoding="async" onError={hideBrokenImageContainer} /></div>}
          <div className="noir-story-copy" data-noir-reveal="chapter" data-noir-step="1">{chapter.year && <p className="noir-story-year">{chapter.year}</p>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div>
        </article></li>;
      })}</ol>
    </div>
  </section>;
}
