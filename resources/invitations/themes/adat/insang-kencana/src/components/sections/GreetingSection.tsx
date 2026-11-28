import { Suspense } from "react";
import GuestName from "@/components/shared/GuestName";
import { KencanaHeading, KencanaMotion } from "@/components/shared/KencanaComposition";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";
interface GreetingSectionProps { couple: InvitationConfig["couple"]; greeting?: InvitationConfig["greeting"]; }
export default function GreetingSection({ couple, greeting }: GreetingSectionProps) {
  return <section id="greeting" className="snap-section flow-section ik-section ik-greeting" style={rhythmVars("greeting")}>
    <div className="section-shell"><KencanaMotion>
      <KencanaHeading eyebrow="Dengan segenap hati">{greeting?.heading ?? "Salam Hangat"}</KencanaHeading>
      <div className="ik-letter" data-kencana-reveal="letter">
        <span className="ik-letter-seal" aria-hidden="true">{couple.groom.name[0]}<span>&amp;</span>{couple.bride.name[0]}</span>
        <p className="ik-eyebrow">Kepada yang terkasih</p>
        <p className="ik-guest"><Suspense fallback="Tamu Undangan"><GuestName /></Suspense></p>
        <p className="ik-letter-message">{greeting?.text ?? "Dengan penuh sukacita, kami mengundang Anda untuk hadir dan turut berbahagia di hari pernikahan kami."}</p>
        <p className="ik-letter-signature">{couple.groom.name} <span>&amp;</span> {couple.bride.name}</p>
      </div>
    </KencanaMotion></div>
  </section>;
}
