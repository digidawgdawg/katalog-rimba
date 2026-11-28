import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import { FramedPhoto, SectionHeading } from "../Ornaments";

export default function LoveStorySection({chapters,locale}:{chapters:InvitationConfig["loveStory"];locale:Locale}) {
  return <div className="bv-section-inner bv-story"><SectionHeading title={getCopy(locale).lovestory}/><div className="bv-story-chapters">{chapters.map((chapter,index)=><article key={index}>
    {safeUrl(chapter.image,true)&&<div className="bv-story-photo"><FramedPhoto src={chapter.image} alt={chapter.chapter}/></div>}
    <div className="bv-story-copy">{chapter.year&&<time>{chapter.year}</time>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div>
    {index<chapters.length-1&&<svg className="bv-story-link" viewBox="0 0 80 44" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d="M8 5C55 1 69 14 53 35" strokeDasharray="3 4"/><path d="m45 29 7 8 9-5"/></svg>}
  </article>)}</div></div>;
}
