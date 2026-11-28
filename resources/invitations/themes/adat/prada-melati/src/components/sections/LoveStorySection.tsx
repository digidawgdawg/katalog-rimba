"use client";
import { PradaHeading, PradaPanel, PradaPhoto } from "@/components/shared/PradaComposition";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import type { InvitationConfig } from "@/lib/config-types";

export default function LoveStorySection({ loveStory }: { loveStory: InvitationConfig["loveStory"] }) {
  return <PradaPanel id="lovestory">
    <PradaHeading eyebrow="Yang tumbuh menjadi rumah" title="Kisah Kami" />
    <ol className="pm-chapters">{loveStory.map((chapter, index) => <li className="pm-chapter" key={`${chapter.chapter}-${index}`}>
      <div className="pm-chapter-heading" data-prada-reveal="copy">
        <span className="pm-chapter-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
        {chapter.year && <p className="pm-eyebrow">{chapter.year}</p>}
        <h3>{chapter.chapter}</h3>
      </div>
      {safeUrl(chapter.image, true) && <div className="pm-chapter-photo" data-prada-reveal="chapter"><PradaPhoto src={chapter.image} alt={chapter.chapter} /></div>}
      <p className="pm-chapter-description" data-prada-reveal="copy">{chapter.description}</p>
    </li>)}</ol>
  </PradaPanel>;
}
