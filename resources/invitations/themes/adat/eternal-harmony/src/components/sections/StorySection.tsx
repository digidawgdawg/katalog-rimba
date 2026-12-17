import type { InvitationConfig, Locale } from "../../lib/config-types";
import { safeUrl } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import Photo from "../Photo";
import { Art, SeigaihaFan, SectionTitle, motionProps } from "../Ornaments";

export default function StorySection({chapters,locale}:{chapters:InvitationConfig["loveStory"];locale:Locale}) {
  const t=getCopy(locale);
  return <div className="eh-story">
    {/* Reference "Written in Time": plums fade-left 2600 at 400/1200, peonies zoom-in-left 2600 at 1400/2200, fan zoom-in-up 2600/1600;
        each ticket zoom-in 1000 with its words fade-up 1000; the room closes on landscape zoom-out 3000 at 700/1200. */}
    <SeigaihaFan className="eh-story-fan" reveal="zoom-in-up" duration={2600} delay={1600}/>
    <SectionTitle title={t.storyTitle}/>
    <Art name="plum-branch" className="eh-story-plum eh-story-plum-start" reveal="fade-right" duration={2600} delay={400} sway={4}/>
    <Art name="plum-branch" className="eh-story-plum eh-story-plum-end" reveal="fade-left" duration={2600} delay={1200} sway={5}/>
    <Art name="peony-left" className="eh-story-peony eh-story-peony-start" reveal="zoom-in-left" duration={2600} delay={1400} sway={3}/>
    <Art name="peony-right" className="eh-story-peony eh-story-peony-end" reveal="zoom-in-left" duration={2600} delay={2200} sway={5}/>
    <ol className="eh-story-scroll">{chapters.map((chapter,index)=><li key={index} className="eh-story-card" {...motionProps({reveal:"zoom-in",duration:1000})}>
      <p className="eh-story-number">{t.chapter} {String(index+1).padStart(2,"0")}{chapter.year&&<span> · {chapter.year}</span>}</p>
      <h3 {...motionProps({reveal:"fade-up",duration:1000})}>{chapter.chapter}</h3>
      {safeUrl(chapter.image,true)&&<div className="eh-story-photo" {...motionProps({reveal:"zoom-in",duration:1000})}><Photo src={chapter.image} alt={chapter.chapter}/></div>}
      <p className="eh-story-text" {...motionProps({reveal:"fade-up",duration:1000})}>{chapter.description}</p>
    </li>)}</ol>
    <Art name="ink-mountains" className="eh-story-waves" reveal="zoom-out" duration={3000} delay={700}/>
    <Art name="crane-pair" className="eh-story-cranes" reveal="zoom-out" duration={3000} delay={1200}/>
  </div>;
}
