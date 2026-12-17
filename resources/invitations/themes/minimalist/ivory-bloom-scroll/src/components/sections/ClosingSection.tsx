import type { InvitationConfig } from "../../lib/config-types";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";
import { Bloom, Monogram } from "../Ornaments";

export default function ClosingSection({config}:{config:InvitationConfig}){
  return <div className="iv-section-inner iv-closing"><div className="iv-closing-emblem" data-ib-reveal="ornament"><Monogram couple={config.couple}/><Bloom/></div><h2 data-ib-reveal="type">{config.closing.heading}</h2><p data-ib-reveal="type">{config.closing.text}</p><p className="iv-closing-names" data-ib-reveal="closing">{config.couple.bride.name} & {config.couple.groom.name}</p>{config.closing.source&&<p data-ib-reveal="type">{config.closing.source}</p>}<footer className="iv-brand-footer" aria-label="Rimba Digital"><RimbaLogo /></footer></div>;
}
