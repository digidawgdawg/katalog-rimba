"use client";
import DemoOrLiveRSVP from "../../../../../../_shared/components/DemoOrLiveRSVP";


import { useRef, useState } from "react";
import { Check, X } from "lucide-react";

import KelirScene from "@/components/shared/KelirScene";
import SceneContent from "@/components/shared/SceneContent";
import SectionHeader from "@/components/shared/SectionHeader";
import { kelirFor } from "@/components/shared/sceneKelir";

type ResponseData = {name: string; attendance: "yes" | "no"; guests: number; message: string};
export default function RSVPSection({ slug, submitResponse }: { slug?: string; submitResponse?: (data: ResponseData) => Promise<void> }) {
  const preset = kelirFor("rsvp");
  const [name, setName] = useState("");
  const [attendance, setAttendance] = useState<"hadir" | "tidak_hadir" | null>(null);
  const [pax, setPax] = useState(1);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !attendance || (!slug && !submitResponse) || loading) return;
    setLoading(true);
    setError("");
    try {
      const data: ResponseData = {name, attendance: attendance === "hadir" ? "yes" : "no", guests: pax, message};
      if (submitResponse) {
        await submitResponse(data);
      } else {
        const response = await fetch("/api/rsvp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, ...data }),
        });
        const result = await response.json() as { message?: string };
        if (response.status !== 201) throw new Error(result.message ?? "Konfirmasi belum tersimpan. Silakan coba lagi.");
      }
      setSubmitted(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Konfirmasi belum tersimpan. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="snap-section">
      <KelirScene preset={preset} kain="KainBadan">
        <SceneContent scroll maxWidth={340}>
          <SectionHeader eyebrow="Konfirmasi Kehadiran" title="RSVP" />
          {error && <p role="alert">{error}</p>}
          {submitted ? (
            <div className="mt-4 flex flex-col items-center gap-4 py-6">
              <span
                style={{ width: 52, height: 52, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid var(--gold)" }}
              >
                <Check size={20} color="var(--gold)" strokeWidth={1.5} />
              </span>
              <p className="font-display" style={{ color: "var(--gold)", fontSize: "clamp(18px, 5cqw, 22px)" }}>Terima Kasih</p>
              <p className="font-body leading-relaxed text-[var(--text-muted)]" style={{ fontSize: 13 }}>
                Konfirmasi Anda telah kami terima. Kami menantikan kehadiran Anda.
              </p>
            </div>
          ) : (
            <DemoOrLiveRSVP demo={!slug&&!submitResponse}><form onSubmit={handleSubmit} className="mt-6 flex w-full flex-col gap-5 text-left">
              <div className="flex flex-col gap-1">
                <label htmlFor="rsvp-name" className="font-label" style={{ color: "var(--text-muted)", fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase" }}>
                  Nama Tamu
                </label>
                <input
                  id="rsvp-name" maxLength={120} autoComplete="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama lengkap Anda"
                  className="input-gold"
                  required
                />
              </div>

              <div className="flex flex-col gap-2.5">
                <label className="font-label" style={{ color: "var(--text-muted)", fontSize: 11, letterSpacing: "0.15em", textTransform: "uppercase" }}>
                  Konfirmasi Kehadiran
                </label>
                {/* Diperbesar (spec revisi): ini pilihan paling penting di form,
                    dulu setara tombol kecil lain — sekarang jelas jadi fokus. */}
                <div className="flex gap-2.5">
                  {(["hadir", "tidak_hadir"] as const).map((opt) => {
                    const active = attendance === opt;
                    const Icon = opt === "hadir" ? Check : X;
                    return (
                      <button
                        key={opt}
                        type="button" aria-pressed={active}
                        onClick={() => setAttendance(opt)}
                        className="font-label flex flex-1 items-center justify-center gap-1.5 text-center"
                        style={{
                          border: `1px solid ${active ? "var(--gold)" : "var(--border)"}`,
                          color: active ? "var(--gold)" : "var(--text-muted)",
                          background: active ? "rgba(201,162,39,0.12)" : "transparent",
                          // Kotak lebih ringkas (dulu 16px 12px terlalu tinggi).
                          padding: "11px 8px",
                          // Teks responsif + nowrap: "Tidak Hadir" tak lagi
                          // menumpuk/pecah dua baris di layar HP sempit.
                          fontSize: "clamp(11px, 3cqw, 13px)",
                          letterSpacing: "0.04em",
                          whiteSpace: "nowrap",
                          textTransform: "uppercase",
                          cursor: "pointer",
                          transition: "border-color 0.2s ease, background 0.2s ease, color 0.2s ease",
                        }}
                      >
                        <Icon size={14} strokeWidth={2} aria-hidden="true" className="shrink-0" />
                        {opt === "hadir" ? "Hadir" : "Tidak Hadir"}
                      </button>
                    );
                  })}
                </div>
              </div>

              {attendance === "hadir" && (
                <div className="flex flex-col gap-2">
                  <label className="font-label" style={{ color: "var(--text-muted)", fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase" }}>
                    Jumlah Tamu
                  </label>
                  <div className="flex items-center gap-4">
                    <button type="button" aria-label="Kurangi jumlah tamu" onClick={() => setPax(Math.max(1, pax - 1))} style={{ width: 32, height: 32, border: "1px solid var(--border)", color: "var(--text-muted)", background: "transparent", cursor: "pointer", fontSize: 18 }}>
                      −
                    </button>
                    <span className="font-display" style={{ color: "var(--gold)", fontSize: "clamp(20px, 5cqw, 26px)", minWidth: "1.5ch", textAlign: "center" }}>
                      {pax}
                    </span>
                    <button type="button" aria-label="Tambah jumlah tamu" onClick={() => setPax(Math.min(5, pax + 1))} style={{ width: 32, height: 32, border: "1px solid var(--border)", color: "var(--text-muted)", background: "transparent", cursor: "pointer", fontSize: 18 }}>
                      +
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="font-label" style={{ color: "var(--text-muted)", fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase" }}>
                  Ucapan (opsional)
                </label>
                <textarea
                  id="rsvp-message" maxLength={1000} aria-label="Ucapan (opsional)"
                  ref={messageRef}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (messageRef.current) {
                      messageRef.current.style.height = "auto";
                      messageRef.current.style.height = `${messageRef.current.scrollHeight}px`;
                    }
                  }}
                  placeholder="Tuliskan ucapan selamat..."
                  className="input-gold resize-none overflow-hidden"
                  rows={1}
                  style={{ minHeight: 40 }}
                />
              </div>

              <div className="flex justify-center pt-1">
                <button type="submit" disabled={loading || (!slug && !submitResponse) || !name || !attendance} className="btn-gold" style={{ opacity: !name || !attendance ? 0.45 : 1 }}>
                  {loading ? "Mengirim..." : "Kirim Konfirmasi"}
                </button>
              </div>
            </form></DemoOrLiveRSVP>
          )}
        </SceneContent>
      </KelirScene>
    </section>
  );
}
