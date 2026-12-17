import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Art, KnotDivider, Peonies, motionProps } from "../Ornaments";

/** Gratitude, on the reference closing's opening beats: clouds zoom-out 3000/1200, words zoom-in 2500/1800, cranes zoom-out 3000/700, flowers zoom-in 3000 at 800/1300. */
export default function ThanksSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  return <div className="eh-thanks">
    <Art name="xiangyun" className="eh-thanks-clouds" reveal="zoom-out" duration={3000} delay={1200}/>
    <div className="eh-thanks-words" {...motionProps({reveal:"zoom-in",duration:2500,delay:1800})}><h2>{config.closing.heading||t.thanksTitle}</h2><KnotDivider/><p>{config.closing.text}</p></div>
    <Art name="crane-pair" className="eh-thanks-cranes" reveal="zoom-out" duration={3000} delay={700}/>
    <Peonies className="eh-thanks-peonies" reveal="zoom-in" duration={3000} delay={800} gap={500}/>
  </div>;
}
