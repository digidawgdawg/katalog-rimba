import type { CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import { LandscapeFrame, SectionHeading } from "../Ornaments";
import Photo from "../Photo";

/** Each chapter is a gold-ruled paper card led by its photograph in the gold landscape frame; the cards pin and
 *  stack over one another as the reader scrolls, like the reference's sticky story. */
export default function LoveStorySection({chapters,locale}:{chapters:InvitationConfig["loveStory"];locale:Locale}) {
  return <div className="ar-section-inner ar-story"><SectionHeading kicker={locale==="id"?"Perjalanan kami":"Our journey"} title={getCopy(locale).lovestory}/><div className="ar-story-chapters">{chapters.map((chapter,index)=><article key={index} className={`ar-story-note ${index%2?"ar-story-note-alt":""}`} style={{"--i":index} as CSSProperties} data-ar-reveal={index%2?"fade-left":"fade-right"}>
    {safeUrl(chapter.image,true)&&<div className="ar-story-photo"><LandscapeFrame><Photo src={chapter.image} alt={chapter.chapter}/></LandscapeFrame></div>}
    <div className="ar-story-copy">{chapter.year&&<time>{chapter.year}</time>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div>
  </article>)}</div></div>;
}
