import type { InvitationConfig } from "../../lib/config-types";
import { Art, DoubleHappiness, motionProps } from "../Ornaments";

/**
 * The quote as a letter out of a red envelope, on the reference quote's timings: envelope zoom-out 3000/700,
 * letter zoom-out 1000/650, mountains inside it zoom-in 3000/600, words zoom-in 1500/850, plum fade-left 3000/600,
 * lotus fade-up 3000/1200, seal fade-up 3000/2000.
 */
export default function QuoteSection({couple}:{couple:InvitationConfig["couple"]}) {
  return <div className="eh-quote">
    <Art name="plum-branch" className="eh-quote-plum" reveal="fade-left" duration={3000} delay={600} sway={5}/>
    <div className="eh-letter" {...motionProps({reveal:"zoom-out",duration:1000,delay:650})}>
      <Art name="ink-mountains" className="eh-letter-mountains" reveal="zoom-in" duration={3000} delay={600}/>
      <span {...motionProps({reveal:"fade-up",duration:3000,delay:2000})}><DoubleHappiness className="eh-letter-xi"/></span>
      <blockquote {...motionProps({reveal:"zoom-in",duration:1500,delay:850})}>{couple.quote}</blockquote>
    </div>
    <Art name="hongbao" className="eh-quote-envelope" reveal="zoom-out" duration={3000} delay={700}/>
    <Art name="lotus-cluster" className="eh-quote-lotus" reveal="fade-up" duration={3000} delay={1200} sway={5}/>
  </div>;
}
