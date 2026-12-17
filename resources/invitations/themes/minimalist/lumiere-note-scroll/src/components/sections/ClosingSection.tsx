import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { asset } from "../../lib/presentation.mjs";
import { Seal, FramedPhoto } from "../Ornaments";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  return <div className="ln-closing">{config.gallery.length>0&&<div className="ln-closing-portrait"><FramedPhoto src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="ln-section-inner ln-closing-copy"><Seal/><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="ln-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="ln-closing-source">{config.closing.source}</p>}
    </div><footer className="elegant-brand-footer" lang={locale} aria-label="Rimba Digital"><span>{locale==="id"?"Dibuat oleh":"Made by"}</span><RimbaLogo src={asset("images/rimba-brand.png")} size={38} className="elegant-brand-logo"/></footer>
  </div>;
}
