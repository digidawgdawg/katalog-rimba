import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { asset } from "../../lib/presentation.mjs";
import { Seal, FramedPhoto } from "../Ornaments";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  return <div className="fv-closing">{config.gallery.length>0&&<div className="fv-closing-portrait"><FramedPhoto src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="fv-section-inner fv-closing-copy"><Seal/><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="fv-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="fv-closing-source">{config.closing.source}</p>}
    </div><footer className="elegant-brand-footer" lang={locale} aria-label="Rimba Digital"><RimbaLogo src={asset("images/rimba-brand.png")} size={38} className="elegant-brand-logo"/></footer>
  </div>;
}
