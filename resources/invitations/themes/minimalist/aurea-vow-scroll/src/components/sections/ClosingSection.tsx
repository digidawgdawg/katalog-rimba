import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Seal, BotanicalArt, FramedPhoto } from "../Ornaments";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  return <div className="av-closing">{config.gallery.length>0&&<div className="av-closing-portrait"><FramedPhoto src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="av-section-inner av-closing-copy"><Seal/><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="av-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="av-closing-source">{config.closing.source}</p>}
    <BotanicalArt kind="botanical" className="av-closing-canopy"/></div><footer className="av-brand-footer" aria-label="Rimba Digital"><RimbaLogo size={48} className="av-rimba-mark"/></footer>
  </div>;
}
