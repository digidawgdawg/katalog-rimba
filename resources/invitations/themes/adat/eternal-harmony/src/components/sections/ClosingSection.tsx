import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import ElegantBrandFooter from "../../../../../../_shared/components/ElegantBrandFooter";
import Photo from "../Photo";
import { Art, DoubleHappiness, GreekKey, Lanterns, NameSeal, motionProps } from "../Ornaments";

/**
 * "With love and gratitude", on the reference closing's data-aos values: arch zoom-out 3000/1200 with its key band,
 * lanterns zoom-in-down 3000 at 900/1400, everything inside zoom-in 2500/1800, flowers zoom-in-up 3000 at 1400/1900,
 * clouds zoom-in 3000 at 800/1300, landscape zoom-out 3000/1200, and the sign-off fade-up 1000/1000.
 */
export default function ClosingSection({config,locale,photo}:{config:InvitationConfig;locale:Locale;photo?:string}) {
  const t=getCopy(locale),{groom,bride,hashtag}=config.couple;
  return <div className="eh-closing">
    <Art name="xiangyun" className="eh-closing-cloud eh-closing-cloud-start" reveal="zoom-in" duration={3000} delay={800}/>
    <Art name="xiangyun" className="eh-closing-cloud eh-closing-cloud-end" reveal="zoom-in" duration={3000} delay={1300}/>
    <div className="eh-closing-arch" {...motionProps({reveal:"zoom-out",duration:3000,delay:1200})}>
      <GreekKey className="eh-closing-key"/>
      <Lanterns className="eh-closing-lanterns" duration={3000} delays={[900,1400]}/>
      <div className="eh-closing-content" {...motionProps({reveal:"zoom-in",duration:2500,delay:1800})}>
        <div className="eh-moon eh-closing-moon" data-eh-closing-photo>
          <span className="eh-moon-window"><Photo src={photo} alt={locale==="id"?`Foto ${groom.name} dan ${bride.name}`:`${groom.name} and ${bride.name}`} fallback={<NameSeal first={groom.name} second={bride.name}/>}/></span>
          <Art name="moon-frame" className="eh-moon-frame"/>
        </div>
        <p className="eh-closing-line">{t.closingLine}</p>
      </div>
      <p className="eh-closing-names" {...motionProps({reveal:"fade-up",duration:1000,delay:1000})}><span>{groom.name}</span><em>&amp;</em><span>{bride.name}</span></p>
      <span {...motionProps({reveal:"fade-up",duration:1000,delay:1000})}><DoubleHappiness className="eh-closing-xi"/></span>
      {(config.closing.source||hashtag)&&<p className="eh-hashtag" {...motionProps({reveal:"fade-up",duration:1000,delay:1000})}>{config.closing.source||hashtag}</p>}
      <div className="eh-florals eh-closing-florals" aria-hidden="true"><Art name="floral-corner-left" className="eh-floral eh-floral-start" reveal="zoom-in-up" duration={3000} delay={1400} sway={4}/><Art name="floral-corner-right" className="eh-floral eh-floral-end" reveal="zoom-in-up" duration={3000} delay={1900} sway={5}/></div>
    </div>
    <Art name="ink-landscape" className="eh-closing-landscape" reveal="zoom-out" duration={3000} delay={1200}/>
    <ElegantBrandFooter locale={locale}/>
  </div>;
}
