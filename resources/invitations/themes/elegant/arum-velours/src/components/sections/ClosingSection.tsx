import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { ArchFrame, FloralCluster, FloralSpray, InitialSeal } from "../Ornaments";
import Photo from "../Photo";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

/** The last portrait stands in the gold arch between the stage's rose corners; the thank-you card is ruled in
 *  gold, closed by a wax seal pressed with the couple's initials, a rose stem at its side and a cluster of roses. */
export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale);
  return <div className="ar-closing">
    <div className="ar-section-inner ar-closing-copy">
      {config.gallery.length>0&&<div className="ar-closing-portrait" data-ar-reveal="zoom-out"><ArchFrame><Photo src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></ArchFrame></div>}
      <div className="ar-thanks-card" data-ar-reveal="fade-up" data-ar-motion-skip>
        <FloralSpray className="ar-thanks-spray" reveal="fade-right" delay={700}/>
        <InitialSeal couple={config.couple} className="ar-thanks-seal" reveal="zoom-in" delay={500}/>
        <h2 data-ar-reveal="zoom-in" data-ar-delay="200">{config.closing.heading}</h2>
        <p data-ar-reveal="fade-up" data-ar-delay="400">{config.closing.text}</p>
        <p className="ar-closing-names" data-ar-reveal="zoom-out" data-ar-delay="600">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>
        {config.closing.source&&<p className="ar-closing-source" data-ar-reveal="fade-up" data-ar-delay="800">{config.closing.source}</p>}
      </div>
      <FloralCluster className="ar-closing-cluster" reveal="zoom-in-up" delay={300}/>
    </div>
    <footer className="elegant-brand-footer ar-brand-footer" lang={locale} aria-label="Rimba Digital"><RimbaLogo size={38} className="elegant-brand-logo"/></footer>
  </div>;
}
