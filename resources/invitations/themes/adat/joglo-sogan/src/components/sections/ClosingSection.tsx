import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { HeritageArt, FramedPhoto, Gunungan, KembarMayang, Surya, Divider } from "../Ornaments";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  return <div className="jg-closing">{config.gallery.length>0&&<div className="jg-closing-portrait"><FramedPhoto src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="jg-section-inner jg-closing-copy"><Surya className="jg-closing-surya"/><span className="jg-closing-kembar" data-jg-motion-skip aria-hidden="true"><KembarMayang className="jg-closing-kembar-left" reveal="rotate-left" delay={400}/><KembarMayang className="jg-closing-kembar-right" reveal="rotate-right" delay={400}/></span><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><Divider className="jg-closing-divider" reveal="down" delay={100}/><p className="jg-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="jg-closing-source">{config.closing.source}</p>}
    <span className="jg-closing-gunungan" data-jg-motion-skip aria-hidden="true"><Gunungan className="jg-closing-gunungan-left" reveal="rotate-left" delay={200}/><Gunungan className="jg-closing-gunungan-right" reveal="rotate-right" delay={200}/></span><HeritageArt kind="floral" className="jg-closing-canopy"/></div><footer className="elegant-brand-footer jg-brand-footer" lang={locale} aria-label="Rimba Digital"><RimbaLogo size={38} className="elegant-brand-logo"/></footer>
  </div>;
}
