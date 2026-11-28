"use client";

import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";
import FloralTitle from "@/components/shared/FloralTitle";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";

export default function ClosingSection({
  couple,
  closing,
}: {
  couple: InvitationConfig["couple"];
  closing?: InvitationConfig["closing"];
}) {

  return (
    <section
      id="closing"
      className="snap-section reveal-scope"
      style={rhythmVars("closing")}
    >

      <div className="section-shell">
        <div data-noir-reveal="closing" data-noir-step="0"
        >
          <FloralTitle as="p">{closing?.heading || "Terima Kasih"}</FloralTitle>
        </div>

        <h2 data-noir-reveal="closing" data-noir-step="1"
          className="type-display"
        >
          {couple.groom.name}
          <span className="amp-stacked">&amp;</span>
          {couple.bride.name}
        </h2>

        <p data-noir-reveal="closing" data-noir-step="2"
          className="type-lead"
        >
          {closing?.text || <>Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila
          Bapak / Ibu / Saudara/i berkenan hadir untuk memberikan doa restu.</>}
        </p>

        <p
          className="type-eyebrow"
        >
          {closing?.source || couple.hashtag}
        </p>
      </div>

      <footer className="closing-brand-footer" aria-label="Rimba Digital">
        <RimbaLogo />
      </footer>
    </section>
  );
}
