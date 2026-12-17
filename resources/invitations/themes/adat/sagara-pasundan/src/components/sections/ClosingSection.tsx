import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Seal, HeritageArt, FramedPhoto } from "../Ornaments";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  return <div className="sp-closing">{config.gallery.length>0&&<div className="sp-closing-portrait"><FramedPhoto src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="sp-section-inner sp-closing-copy"><Seal/><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="sp-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="sp-closing-source">{config.closing.source}</p>}
    <HeritageArt kind="floral" className="sp-closing-canopy"/></div><footer className="sp-brand" aria-label="Rimba Digital"><RimbaLogo size={48}/></footer>
  </div>;
}
