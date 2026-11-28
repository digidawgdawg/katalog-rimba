"use client";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";
import { KencanaHeading, KencanaMotion } from "@/components/shared/KencanaComposition";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";
export default function ClosingSection({ couple, closing }: { couple: InvitationConfig["couple"]; closing?: InvitationConfig["closing"] }) {
  return <section id="closing" className="snap-section flow-section ik-section ik-closing" style={rhythmVars("closing")}>
    <div className="section-shell"><KencanaMotion>
      <KencanaHeading eyebrow="Dengan sepenuh hati">{closing?.heading || "Terima Kasih"}</KencanaHeading>
      <p className="ik-intro" data-kencana-reveal="copy">{closing?.text || "Merupakan kebahagiaan bagi kami apabila Anda berkenan hadir untuk memberikan doa restu."}</p>
      <p className="ik-closing-names" data-kencana-reveal="copy">{couple.groom.name}<span>&amp;</span>{couple.bride.name}</p>
      <p className="ik-eyebrow" data-kencana-reveal="copy">{closing?.source || couple.hashtag}</p>
      <footer className="ik-brand" aria-label="Rimba Digital" data-kencana-reveal="copy">
        <RimbaLogo />
      </footer>
    </KencanaMotion></div>
  </section>;
}
