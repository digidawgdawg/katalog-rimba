import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import Photo from "../Photo";
import { Art, KnotDivider, Lanterns, NameSeal, motionProps } from "../Ornaments";

/**
 * Two hearts, choreographed like the reference's framed photo block: cloud wash zoom-in 2500/300,
 * the framed print zoom-in 2500/500 with its photo zoom-out 2500/1800, lanterns zoom-in-down 2500/2300·2600.
 */
export default function HeroSection({config,locale,photo}:{config:InvitationConfig;locale:Locale;photo?:string}) {
  const t=getCopy(locale),{groom,bride,hashtag}=config.couple;
  return <div className="eh-hero">
    <Lanterns className="eh-hero-lanterns" delays={[2300,2600]}/>
    <p className="eh-hero-line" {...motionProps({reveal:"fade-down",duration:2500,delay:300})}>{t.heroLine}</p>
    <div className="eh-hero-print">
      <Art name="xiangyun" className="eh-hero-clouds" reveal="zoom-in" duration={2500} delay={300}/>
      <figure className="eh-polaroid" {...motionProps({reveal:"zoom-in",duration:2500,delay:500})}>
        <span className="eh-polaroid-window" {...motionProps({reveal:"zoom-out",duration:2500,delay:1800})}><Photo src={photo} alt={locale==="id"?`Foto ${groom.name} dan ${bride.name}`:`${groom.name} and ${bride.name}`} fallback={<NameSeal first={groom.name} second={bride.name}/>}/></span>
        <figcaption>{groom.name} <em>&amp;</em> {bride.name}</figcaption>
      </figure>
    </div>
    <KnotDivider reveal="fade-up" duration={1000} delay={800}/>
    <time className="eh-hero-date" dateTime={config.weddingDate||undefined} {...motionProps({reveal:"fade-up",duration:1000})}>{formatDate(config.weddingDate,locale)}</time>
    {hashtag&&<p className="eh-hashtag" {...motionProps({reveal:"fade-up",duration:2500,delay:500})}>{hashtag}</p>}
  </div>;
}
