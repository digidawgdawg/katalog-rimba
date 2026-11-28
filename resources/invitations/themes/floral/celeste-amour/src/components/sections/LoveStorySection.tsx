import type { InvitationConfig, Locale } from "../../lib/config-types";
import { safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Flourish } from "../Ornaments";
import { Butterfly } from "../BotanicalArt";

export default function LoveStorySection({config,locale}:{config:InvitationConfig;locale:Locale}){
  return <div className="ca-letter ca-story"><Butterfly className="ca-story-butterfly"/><Flourish/><h2>{getCopy(locale).lovestory}</h2>
    <div className="ca-story-chapters">{config.loveStory.map((chapter,index)=><article key={index}>
      {safeUrl(chapter.image,true)&&<figure className="ca-chapter-photo"><img src={chapter.image} alt={chapter.chapter} width={720} height={900} loading="lazy" decoding="async"/></figure>}
      <div className="ca-chapter-copy">{chapter.year&&<time>{chapter.year}</time>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div>
    </article>)}</div>
  </div>;
}
