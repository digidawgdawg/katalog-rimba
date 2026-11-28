"use client";
import { KencanaHeading, KencanaMotion, KencanaPhoto, kencanaPhoto } from "@/components/shared/KencanaComposition";
import { KencanaBand } from "@/components/shared/KencanaArt";
import { rhythmVars } from "@/lib/rhythm";
import type { LoveStoryChapter } from "@/lib/config-types";
export default function LoveStorySection({ loveStory = [] }: { loveStory?: LoveStoryChapter[] }) {
  if (!loveStory.length) return null;
  return <section id="lovestory" className="snap-section flow-section ik-section ik-story" style={rhythmVars("lovestory")}>
    <div className="section-shell"><KencanaMotion>
      <KencanaHeading eyebrow="Terjalin, satu demi satu">Kisah Kami</KencanaHeading>
      <p className="ik-intro" data-kencana-reveal="copy">Dari sebuah pertemuan, menjadi satu tujuan.</p>
      <ol className="ik-chapters">{loveStory.map((chapter, index) => <li className="ik-chapter" key={chapter.chapter + index}>
        <div className="ik-chapter-label" data-kencana-reveal="heading"><span className="ik-chapter-mark" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><span className="ik-eyebrow">{chapter.year || "Catatan cinta"}</span></div>
        {kencanaPhoto(chapter.image) && <div className="ik-chapter-photo" data-kencana-reveal="story"><KencanaPhoto src={chapter.image} alt={chapter.chapter} /></div>}
        <div className="ik-chapter-copy" data-kencana-reveal="copy"><h3>{chapter.chapter}</h3><p>{chapter.description}</p></div>
        {index < loveStory.length - 1 && <KencanaBand />}
      </li>)}</ol>
    </KencanaMotion></div>
  </section>;
}
