import type { InvitationConfig } from "../../lib/config-types";
import { Heading } from "../Stationery";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

export default function ClosingSection({config}:{config:InvitationConfig}) {
  return <div className="mb-slide-content mb-closing mb-cinema"><Heading>{config.closing.heading}</Heading><p data-mb-reveal="type">{config.closing.text}</p><p className="mb-signature" data-mb-reveal="closing"><span>{config.couple.bride.name}</span><span>&amp; {config.couple.groom.name}</span></p>{config.closing.source&&<p data-mb-reveal="type">{config.closing.source}</p>}<footer className="mb-brand-footer" aria-label="Rimba Digital"><RimbaLogo /></footer></div>;
}
