import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Seal, HeritageArt, FramedPhoto } from "../Ornaments";
import ElegantBrandFooter from "../../../../../../_shared/components/ElegantBrandFooter";

export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  return <div className="np-closing">{config.gallery.length>0&&<div className="np-closing-portrait"><FramedPhoto src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="np-section-inner np-closing-copy"><Seal/><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="np-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="np-closing-source">{config.closing.source}</p>}
    <HeritageArt kind="floral" className="np-closing-canopy"/></div><ElegantBrandFooter locale={locale}/>
  </div>;
}
