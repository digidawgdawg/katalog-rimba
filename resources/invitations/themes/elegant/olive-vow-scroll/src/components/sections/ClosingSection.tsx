import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import Photo from "../Photo";
import { Bloom, Monogram } from "../Ornaments";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  return <div className="ov-section-inner ov-closing">{config.gallery.length>0&&<div className="ov-closing-portrait" data-ol-reveal="photo"><Photo src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}<div className="ov-closing-emblem" data-ol-reveal="ornament"><Monogram couple={config.couple}/><Bloom/></div><h2 data-ol-reveal="type">{config.closing.heading}</h2><p data-ol-reveal="type">{config.closing.text}</p><p className="ov-closing-names" data-ol-reveal="closing">{config.couple.bride.name} & {config.couple.groom.name}</p>{config.closing.source&&<p data-ol-reveal="type">{config.closing.source}</p>}<footer className="ov-brand-footer" aria-label="Rimba Digital"><RimbaLogo /></footer></div>;
}
