"use client";

import { useId, useState } from "react";
import { buildFailureReport, whatsappReportUrl, type FailureKind } from "@/lib/failure-report";

export default function FailureReport({ section, kind, whatsapp }: { section: string; kind: FailureKind; whatsapp?: string }) {
  const id = useId();
  const [report] = useState(() => buildFailureReport(section, kind));
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  const url = whatsappReportUrl(whatsapp, report);
  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard unavailable");
      await navigator.clipboard.writeText(report);
      setStatus("copied");
    } catch { setStatus("manual"); }
  }
  return <div className="warm-failure-report">
    <div className="warm-failure-actions">
      <button type="button" onClick={copy}>Salin laporan</button>
      {url && <a href={url} target="_blank" rel="noopener noreferrer">Laporkan via WhatsApp</a>}
    </div>
    <p role="status">{status === "copied" ? "Laporan disalin. Anda dapat meneruskannya ke developer." : status === "manual" ? "Salin teks laporan di bawah secara manual." : "Jika kendala berulang, sertakan laporan ini saat menghubungi developer."}</p>
    <details open={status === "manual" || undefined}>
      <summary>Detail laporan</summary>
      <label htmlFor={id}>Laporan untuk developer</label>
      <textarea id={id} readOnly rows={5} value={report} onFocus={event => event.currentTarget.select()} />
    </details>
  </div>;
}
