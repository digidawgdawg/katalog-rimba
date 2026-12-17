import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import Photo from "../Photo";
import { Bloom, Monogram } from "../Ornaments";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  return <><div className="sg-section-inner sg-closing">{config.gallery.length>0&&<div className="sg-closing-portrait"><Photo src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}<div className="sg-closing-emblem"><Monogram couple={config.couple}/><Bloom/></div><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="sg-closing-names">{config.couple.bride.name} & {config.couple.groom.name}</p>{config.closing.source&&<p>{config.closing.source}</p>}</div><footer className="elegant-brand-footer" lang={locale} aria-label="Rimba Digital"><RimbaLogo/></footer></>;
}
