import KelirScene from "@/components/shared/KelirScene";
import SceneContent from "@/components/shared/SceneContent";
import GiltTitle from "@/components/shared/GiltTitle";
import { kelirFor } from "@/components/shared/sceneKelir";
import type { InvitationConfig } from "@/lib/config-types";
import defaults from "../../../invitation.config.json";
import ElegantBrandFooter from "../../../../../../_shared/components/ElegantBrandFooter";

export default function ClosingSection({ couple, closing = defaults.closing }: { couple: InvitationConfig["couple"]; closing?: InvitationConfig["closing"] }) {
  const preset = kelirFor("closing");

  return (
    <section className="snap-section pm-closing">
      <KelirScene preset={preset} kain="KainBadan">
        <SceneContent maxWidth={340}>
          <GiltTitle>
            <span data-prada-reveal="copy" className="font-label text-halo text-xs uppercase tracking-[0.3em] text-[var(--gold)]">{closing.heading}</span>
          </GiltTitle>
          <h2
            data-prada-reveal="heading"
            className="font-display text-gold-gradient mt-4"
            style={{ fontSize: "clamp(40px, 12cqw, 66px)", lineHeight: 1.05 }}
          >
            {couple.groom.name}
          </h2>
          <div data-prada-reveal="rule" className="my-2 flex items-center justify-center gap-3">
            <div className="gold-divider" />
            <span className="font-display" style={{ color: "var(--gold)", fontSize: 22 }}>&amp;</span>
            <div className="gold-divider" />
          </div>
          <h2
            data-prada-reveal="heading"
            className="font-display text-gold-gradient"
            style={{ fontSize: "clamp(40px, 12cqw, 66px)", lineHeight: 1.05 }}
          >
            {couple.bride.name}
          </h2>
          <p
            data-prada-reveal="copy"
            className="font-body text-halo mx-auto mt-6 italic leading-relaxed text-[var(--text-muted)]"
            style={{ fontSize: "clamp(12px, 3.2cqw, 14px)", maxWidth: 300 }}
          >
            {closing.text}
            {closing.source && <span className="font-label mt-2 block not-italic" style={{ color: "var(--text)", fontSize: 12, letterSpacing: "0.04em" }}>
              {closing.source}
            </span>}
          </p>
          <div data-prada-reveal="rule" className="gold-divider-full mx-auto mt-8" style={{ maxWidth: 220 }} />
          <p data-prada-reveal="copy" className="font-label text-halo mt-4" style={{ color: "var(--gold)", fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase" }}>
            {couple.hashtag}
          </p>
        </SceneContent>
      </KelirScene>
      <ElegantBrandFooter />
    </section>
  );
}
