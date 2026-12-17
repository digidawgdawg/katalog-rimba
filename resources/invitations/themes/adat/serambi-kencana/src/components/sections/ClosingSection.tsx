import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Seal, HeritageArt, FramedPhoto, MelayuCorner, Songket } from "../Ornaments";
import ElegantBrandFooter from "../../../../../../_shared/components/ElegantBrandFooter";

export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  return <div className="sk-closing"><Songket className="sk-closing-songket"/><MelayuCorner className="sk-closing-corner"/>{config.gallery.length>0&&<div className="sk-closing-portrait"><FramedPhoto src={config.gallery[0].src} alt={t.photo}/></div>}
    <div className="sk-section-inner sk-closing-copy"><Seal/><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="sk-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="sk-closing-source">{config.closing.source}</p>}
    <HeritageArt kind="botanical" className="sk-closing-canopy"/></div><ElegantBrandFooter locale={locale}/>
  </div>;
}
