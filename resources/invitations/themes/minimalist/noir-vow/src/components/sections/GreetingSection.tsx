"use client";
import { rhythmVars } from "@/lib/rhythm";
import { Suspense } from "react";
import GuestName from "@/components/shared/GuestName";
import type { InvitationConfig } from "@/lib/config-types";

export default function GreetingSection({ couple, greeting }: { couple: InvitationConfig["couple"]; greeting?: InvitationConfig["greeting"] }) {
  return <section style={rhythmVars("greeting")} id="greeting" className="snap-section flow-section reveal-scope noir-greeting">
    <div className="section-shell">
      <h2 data-noir-reveal="greeting" className="noir-title">{greeting?.heading || "Dengan Sukacita"}</h2>
      <p data-noir-reveal="greeting" data-noir-step="1">Kepada Yth.</p><p data-noir-reveal="greeting" data-noir-step="1" className="noir-guest"><Suspense fallback="Tamu Undangan"><GuestName /></Suspense></p>
      <p data-noir-reveal="greeting" data-noir-step="2">{greeting?.text || "Dengan penuh sukacita, kami mengundang Anda untuk hadir dan turut berbahagia di hari pernikahan kami. Kehadiran serta doa Anda akan membuat hari ini semakin berarti."}</p>
      <p data-noir-reveal="greeting" data-noir-step="3" className="noir-signature">{couple.groom.name} &amp; {couple.bride.name}</p>
    </div>
  </section>;
}
