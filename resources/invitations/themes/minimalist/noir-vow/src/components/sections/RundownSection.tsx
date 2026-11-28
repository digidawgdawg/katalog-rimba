"use client";

// ─── Susunan Acara — Rundown ──────────────────────────────────────────────────
// Dua linimasa (Akad & Resepsi) dalam kartu kertas bergaya GiftSection.
// Diadaptasi dari RundownSection prada-melati, diterjemahkan ke bahasa visual
// soft-bloom. Duduk setelah Gift (LatarDaun) → mood + soft-wash agar latar
// bergantian, bukan dua latar foto beruntun.

import FloralTitle from "@/components/shared/FloralTitle";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig, RundownItem } from "@/lib/config-types";

function Timeline({ title, items }: { title: string; items: RundownItem[] }) {
  if (items.length === 0) return null;

  return (
    <div className="card-solid rundown-card flex w-full flex-col text-left">
      <span data-noir-reveal="group" className="type-label-accent">{title}</span>
      <div className="flex flex-col">
        {/* Garis pemisah antar-baris lewat :not(:first-child) di CSS, bukan
            ternary borderTop di JSX — satu baris aturan, bukan cabang render. */}
        {items.map((item, i) => (
          <div key={i} data-noir-reveal="group" data-noir-step={i % 4} className="rundown-row flex items-baseline">
            <span className="type-meta rundown-time">{item.time}</span>
            <span className="type-list">{item.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RundownSection({
  rundown,
}: {
  rundown: NonNullable<InvitationConfig["rundown"]>;
}) {

  return (
    <section
      id="rundown"
      className="snap-section flow-section mood-butter reveal-scope"
      style={rhythmVars("rundown")}
    >

      <div className="section-shell">
        <p
          className="type-eyebrow"
        >
          Rundown
        </p>

        <div data-noir-reveal="group" data-noir-step="0">
          <FloralTitle serif>Susunan Acara</FloralTitle>
        </div>

        <div
          className="flex w-full flex-col"
          style={{ gap: "var(--space-group)" }}
        >
          <Timeline title="Akad Nikah" items={rundown.akad} />
          <Timeline title="Resepsi" items={rundown.resepsi} />
        </div>
      </div>
    </section>
  );
}
