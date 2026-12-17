import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import Photo from "../Photo";
import {Monogram} from "../Ornaments";
import {AtelierBloom as Bloom} from "../RoseraieArt";

export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  return <div className="rs-section-inner rs-closing">
    {config.gallery.length>0&&<div className="rs-closing-portrait"><Photo src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="rs-closing-copy"><div className="rs-closing-emblem"><Monogram couple={config.couple}/><Bloom/></div>{config.closing.heading&&<h2>{config.closing.heading}</h2>}{config.closing.text&&<p>{config.closing.text}</p>}<p className="rs-closing-names">{config.couple.bride.name} & {config.couple.groom.name}</p>{config.closing.source&&<p>{config.closing.source}</p>}
    </div>
    <footer className="rs-footer" aria-label="Rimba Digital"><RimbaLogo/></footer>
  </div>;
}
