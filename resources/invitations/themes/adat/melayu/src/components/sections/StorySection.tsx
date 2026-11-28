import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import type { InvitationConfig } from "../../lib/config-types";
import { Ornament, Section } from "../Decor";

export default function StorySection({chapters,locale}:{chapters:InvitationConfig["loveStory"];locale:InvitationConfig["locale"]}){
  return <Section title={locale==="en"?"Our story":"Kisah Kami"} className="ml-story-section" scene="flowerbed">
    <div className="ml-chapters">{chapters.map((chapter,index)=>{
      const photo=safeUrl(chapter.image,true);
      return <article className="ml-chapter" key={index} data-story-layout={index%2?"landscape":"portrait"}>
        {photo&&<div className="ml-story-photo" data-ml-reveal="story">
          <img src={photo} alt={chapter.chapter} loading="lazy" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/>
          <Ornament name="melayu-jasmine-corner-v6" className="ml-story-botanical"/>
        </div>}
        <div className="ml-chapter-copy">
          {chapter.year&&<p className="ml-eyebrow ml-story-year" data-ml-reveal="copy">{chapter.year}</p>}
          {chapter.chapter&&<h3 data-ml-reveal="heading">{chapter.chapter}</h3>}
          {chapter.description&&<p data-ml-reveal="copy">{chapter.description}</p>}
        </div>
      </article>;
    })}</div>
  </Section>;
}
