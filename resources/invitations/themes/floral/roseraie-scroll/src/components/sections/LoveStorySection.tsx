import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import Photo from "../Photo";
import {AtelierFrameFlower as FrameFlower} from "../RoseraieArt";

export default function LoveStorySection({chapters,locale}:{chapters:InvitationConfig["loveStory"];locale:Locale}) {
  return <div className="rs-section-inner rs-story"><h2>{getCopy(locale).lovestory}</h2><div className="rs-story-chapters">{chapters.map((chapter,index)=><article className="rs-story-chapter" key={index}>
    {safeUrl(chapter.image,true)&&<div className="rs-story-photo"><div className="rs-story-photo-mat"><Photo src={chapter.image} alt={chapter.chapter}/></div><FrameFlower/></div>}
    <div className="rs-story-copy">{chapter.year&&<time>{chapter.year}</time>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div>
  </article>)}</div></div>;
}
