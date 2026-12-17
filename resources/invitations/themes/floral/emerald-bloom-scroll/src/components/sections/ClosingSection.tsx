import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Seal, ImperialArt, FramedPhoto } from "../Ornaments";
import ElegantBrandFooter from "../../../../../../_shared/components/ElegantBrandFooter";

export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  return <div className="eb-closing">{config.gallery.length>0&&<div className="eb-closing-portrait"><FramedPhoto src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="eb-section-inner eb-closing-copy"><Seal/><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="eb-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="eb-closing-source">{config.closing.source}</p>}
    <ImperialArt kind="canopy" className="eb-closing-canopy"/></div><ElegantBrandFooter locale={locale}/>
  </div>;
}
