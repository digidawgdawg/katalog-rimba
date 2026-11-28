"use client";

// ─── Turut Mengundang — Keluarga & Kerabat ────────────────────────────────────
// Daftar keluarga/kerabat yang turut mengundang: nama serif italic + catatan
// kecil. Diadaptasi dari TurutMengundangSection prada-melati, diterjemahkan ke
// bahasa visual soft-bloom. Duduk sebelum Closing (LatarPadang) → mood-meadow
// (belum dipakai section lain) supaya nuansanya tidak mengulang tetangganya.

import FloralTitle from "@/components/shared/FloralTitle";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";

export default function TurutMengundangSection({
  turutMengundang,
}: {
  turutMengundang: NonNullable<InvitationConfig["turutMengundang"]>;
}) {

  return (
    <section
      id="turut"
      className="snap-section flow-section mood-meadow reveal-scope"
      style={rhythmVars("turut")}
    >

      <div className="section-shell">
        <p
          className="type-eyebrow"
        >
          Turut Mengundang
        </p>

        <div data-noir-reveal="group" data-noir-step="0">
          <FloralTitle serif>Keluarga &amp; Kerabat</FloralTitle>
        </div>

        <p data-noir-reveal="group" data-noir-step="1"
          className="type-body"
          style={{ maxWidth: "36ch" }}
        >
          Terima kasih kepada keluarga dan kerabat yang turut mengundang serta
          mendoakan kebahagiaan kami.
        </p>

        <div
          className="flex w-full flex-col items-center"
          style={{ gap: "var(--space-group)" }}
        >
          {turutMengundang.map((item, i) => (
            <div key={i} data-noir-reveal="group" data-noir-step={i % 4} className="flex flex-col items-center" style={{ gap: "var(--space-2xs)" }}>
              <span className="type-name">{item.name}</span>
              {item.note && <span className="type-caption">{item.note}</span>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
