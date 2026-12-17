import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import Photo from "../Photo";
import { Art, DoubleHappiness, LineIcon, NameSeal, motionProps } from "../Ornaments";

/**
 * The first page after the gate lifts. Timings are the reference hero's data-aos values:
 * the reference hero's effects, retimed into one cascade so the page builds piece by piece as the
 * doors part: scenery, arch, portrait, clouds, the four floral layers, then the words one line at a time (~3s).
 * The whole page also settles from the gate's camera push (eh-camera-settle in globals.css).
 */
export default function CoverSection({couple,weddingDate,title="",guest="",locale="id",photo,onOpen}:{couple:InvitationConfig["couple"];weddingDate:string;title?:string;guest?:string;locale?:Locale;photo?:string;onOpen?:()=>void;master?:boolean}) {
  const t=getCopy(locale);
  return <div className="eh-cover">
    <Art name="ink-landscape" className="eh-cover-landscape" eager reveal="zoom-out" duration={1800} delay={0}/>
    <div className="eh-cover-stage">
      <Art name="xiangyun" className="eh-cover-cloud eh-cover-cloud-start" eager reveal="zoom-in" duration={1400} delay={550}/>
      <Art name="xiangyun" className="eh-cover-cloud eh-cover-cloud-end" eager reveal="zoom-in" duration={1400} delay={700}/>
      <span className="eh-cover-arch" aria-hidden="true" {...motionProps({reveal:"zoom-in-up",duration:1200,delay:150})}/>
      <div className="eh-moon eh-cover-moon" {...motionProps({reveal:"zoom-out",duration:1300,delay:320})}>
        <span className="eh-moon-window"><Photo src={photo} eager alt={locale==="id"?`Foto ${couple.groom.name} dan ${couple.bride.name}`:`${couple.groom.name} and ${couple.bride.name}`} fallback={<NameSeal first={couple.groom.name} second={couple.bride.name}/>}/></span>
        <Art name="moon-frame" className="eh-moon-frame" eager/>
      </div>
      <div className="eh-florals eh-cover-florals" aria-hidden="true">
        <Art name="peony-left" className="eh-floral-back eh-floral-back-start" eager reveal="fade-up-right" duration={1400} delay={1050} sway={5}/>
        <Art name="peony-right" className="eh-floral-back eh-floral-back-end" eager reveal="fade-up-left" duration={1400} delay={1200} sway={5}/>
        <Art name="floral-corner-left" className="eh-floral eh-floral-start" eager reveal="fade-up-right" duration={1400} delay={800} sway={4}/>
        <Art name="floral-corner-right" className="eh-floral eh-floral-end" eager reveal="fade-up-left" duration={1400} delay={920} sway={3}/>
      </div>
    </div>
    <div className="eh-cover-copy">
      <span {...motionProps({reveal:"zoom-in",duration:900,delay:1350})}><DoubleHappiness className="eh-cover-xi"/></span>
      <p className="eh-cover-kicker" {...motionProps({reveal:"fade-down",duration:1000,delay:1500})}>{title||t.invitation}</p>
      <h1 className="eh-cover-names" {...motionProps({reveal:"zoom-in",duration:1200,delay:1680})}><span>{couple.groom.name}</span><em>&amp;</em><span>{couple.bride.name}</span></h1>
      <time className="eh-cover-date" dateTime={weddingDate||undefined} {...motionProps({reveal:"fade-up",duration:1000,delay:1950})}>{formatDate(weddingDate,locale)}</time>
      <p className="eh-cover-guest" {...motionProps({reveal:"fade-up",duration:1000,delay:2120})}><span>{t.guest}</span><strong>{guest||t.guestDefault}</strong></p>
      <button type="button" className="eh-cover-next" {...motionProps({reveal:"fade-up",duration:1000,delay:2300})} onClick={onOpen} aria-label={locale==="id"?"Lanjut ke undangan":"Continue to the invitation"}><LineIcon kind="chevron"/></button>
    </div>
  </div>;
}
