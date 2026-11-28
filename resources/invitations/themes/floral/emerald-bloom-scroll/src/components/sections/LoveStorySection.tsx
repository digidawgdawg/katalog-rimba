import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import { FramedPhoto, SectionHeading } from "../Ornaments";

export default function LoveStorySection({chapters,locale}:{chapters:InvitationConfig["loveStory"];locale:Locale}) {
  return <div className="eb-section-inner eb-story"><SectionHeading title={getCopy(locale).lovestory}/><div className="eb-story-chapters">{chapters.map((chapter,index)=><article key={index}>
    {safeUrl(chapter.image,true)&&<div className="eb-story-photo"><FramedPhoto src={chapter.image} alt={chapter.chapter}/></div>}
    <div className="eb-story-copy">{chapter.year&&<time>{chapter.year}</time>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div>
  </article>)}</div></div>;
}
