"use client";
import { useEffect, useRef, useState } from "react";
import { Copy, Check } from "lucide-react";
import { KencanaHeading, KencanaMotion } from "@/components/shared/KencanaComposition";
import { KencanaCorners } from "@/components/shared/KencanaArt";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";

export default function GiftSection({ bankAccounts }: { bankAccounts: InvitationConfig["bankAccounts"] }) {
  const [copied, setCopied] = useState<number | null>(null), [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy(number: string, index: number) {
    setError("");
    const clean = number.replace(/\s/g, "");
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(clean);
      else {
        const node = document.createElement("textarea");
        node.value = clean; node.style.cssText = "position:fixed;opacity:0;pointer-events:none";
        const active = document.activeElement as HTMLElement | null;
        document.body.appendChild(node);
        try { node.select(); if (!document.execCommand("copy")) throw new Error("copy"); }
        finally { node.remove(); active?.focus(); }
      }
      setCopied(index); clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(null), 2400);
    } catch { setError("Nomor belum tersalin. Silakan salin nomor rekening secara manual."); }
  }
  return <section id="gift" className="snap-section flow-section ik-section ik-gift" style={rhythmVars("gift")}>
    <div className="section-shell"><KencanaMotion>
      <KencanaHeading eyebrow="Doa Anda, hadiah terindah">Tanda Kasih</KencanaHeading>
      <p className="ik-intro" data-kencana-reveal="copy">Doa dan kehadiran Anda adalah hadiah terindah bagi kami. Bila berkenan memberi tanda kasih, berikut rekening kami.</p>
      {bankAccounts.map((account, index) => <div className="ik-bank" key={index} data-kencana-reveal="letter"><KencanaCorners />
        <p className="ik-eyebrow">{account.bank}</p><p className="ik-bank-number">{account.number}</p><p>a.n. {account.name}</p>
        <button type="button" className="ik-button ik-button-outline" onClick={() => copy(account.number, index)}>{copied === index ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}{copied === index ? "Nomor tersalin" : "Salin rekening"}</button>
      </div>)}
      <p role="status" className="ik-form-status">{error || (copied !== null ? "Nomor rekening berhasil disalin." : "")}</p>
    </KencanaMotion></div>
  </section>;
}
