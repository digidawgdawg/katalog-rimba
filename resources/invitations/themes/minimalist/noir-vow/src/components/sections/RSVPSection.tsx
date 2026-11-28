"use client";
import DemoOrLiveRSVP from "../../../../../../_shared/components/DemoOrLiveRSVP";


import { useRef, useState } from "react";
import { Check } from "lucide-react";
import FloralTitle from "@/components/shared/FloralTitle";
import { rhythmVars } from "@/lib/rhythm";
import type { ResponseData } from "../../../../../../_shared/lib/useRimbaRenderer";

export default function RSVPSection({ slug, submitResponse }: { slug?: string; submitResponse?: (data: ResponseData) => Promise<void> }) {
  const ref = useRef(null);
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
    if (!name || !attendance || !slug || loading) return;
    setLoading(true);
    setError("");
    try {
      const data: ResponseData = { name, attendance: attendance === "hadir" ? "yes" : "no", guests: pax, message };
      if (submitResponse) {
        await submitResponse(data);
        setSubmitted(true);
        return;
      }
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, ...data }),
      });
      const result = await response.json() as { message?: string };
      if (response.status !== 201) throw new Error(result.message ?? "Konfirmasi belum tersimpan. Silakan coba lagi.");
      setSubmitted(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Konfirmasi belum tersimpan. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="rsvp" className="snap-section flow-section mood-mist reveal-scope" style={rhythmVars("rsvp")}>

      {/* Tanpa scroller dalam (overflow-y-auto + maxHeight): dulu ia "menelan"
          gulir halaman sampai mentok → terasa nyangkut seperti magnet di section
          ini. Kini section memanjang alami dan halaman yang menggulir. */}
      <div ref={ref} className="section-shell">
        <div
          className="panel flex w-full flex-col items-center text-center"
          style={{ padding: "clamp(30px, 8vw, 40px)", gap: "var(--space-block)" }}
        >
          <p
            className="type-eyebrow"
          >
            Konfirmasi Kehadiran
          </p>

          <div data-noir-reveal="fade" data-noir-step="0"
          >
            <FloralTitle serif>RSVP</FloralTitle>
          </div>

          {!slug && submitResponse && <p role="status">Ini adalah preview desain. Konfirmasi kehadiran tersedia pada undangan yang telah diterbitkan.</p>}
          {error && <p role="alert">{error}</p>}
          {submitted ? (
            <div className="flex flex-col items-center noir-rsvp-feedback" style={{ gap: "var(--space-md)" }}>
              <div className="icon-badge icon-badge-accent" style={{ width: 62, height: 62 }}>
                <Check size={24} color="var(--accent)" strokeWidth={1.5} />
              </div>
              <p className="type-heading">Terima Kasih</p>
              <p className="type-body">
                Konfirmasi Anda telah kami terima.<br />
                Kami menantikan kehadiran Anda.
              </p>
            </div>
          ) : (
            <DemoOrLiveRSVP demo={!slug&&!submitResponse}><form
              onSubmit={handleSubmit}
              className="flex w-full flex-col text-left"
              // 20px antar-field — angka form warm-narrative yang juga dipakai
              // prada-melati (spec spacing §2.4), di sini lewat --space-lg.
              style={{ gap: "var(--space-lg)" }}
            >
              {/* Name */}
              <div className="flex flex-col gap-1">
                <label className="type-label">Nama Tamu</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama lengkap Anda" className="input-field" required />
              </div>

              {/* Attendance */}
              <div className="flex flex-col gap-2">
                <label className="type-label">Konfirmasi</label>
                <div className="flex gap-2">
                  {/* Rupa keadaan terpilih ditentukan CSS lewat [aria-pressed],
                      jadi atribut aksesibilitas dan tampilan tak bisa berbeda.
                      Tinggi kotak (padding 11px di .btn-choice) disamakan dengan
                      prada-melati — jangan diganti utilitas py-* Tailwind:
                      preflight menyetel padding:0 pada <button> dan utilitasnya
                      tak ikut ter-generate, dulu tombolnya jadi cuma ~21px. */}
                  {(["hadir", "tidak_hadir"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAttendance(opt)}
                      aria-pressed={attendance === opt}
                      className="btn-choice"
                    >
                      {opt === "hadir" ? "Hadir" : "Tidak Hadir"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pax */}
              {attendance === "hadir" && (
                <div className="flex flex-col gap-2">
                  <label className="type-label">Jumlah Tamu</label>
                  <div className="flex items-center" style={{ gap: "var(--space-md)" }}>
                    <button type="button" aria-label="Kurangi jumlah tamu" onClick={() => setPax(Math.max(1, pax - 1))} className="btn-round">−</button>
                    <span className="type-figure" style={{ minWidth: "1.5ch", textAlign: "center" }}>{pax}</span>
                    <button type="button" aria-label="Tambah jumlah tamu" onClick={() => setPax(Math.min(5, pax + 1))} className="btn-round">+</button>
                  </div>
                </div>
              )}

              {/* Message */}
              <div className="flex flex-col gap-1">
                <label className="type-label">Ucapan (opsional)</label>
                <textarea
                  ref={messageRef}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (messageRef.current) {
                      messageRef.current.style.height = "auto";
                      messageRef.current.style.height = `${messageRef.current.scrollHeight}px`;
                    }
                  }}
                  placeholder="Tuliskan ucapan & doa..."
                  className="input-field overflow-hidden resize-none"
                  rows={1}
                  style={{ minHeight: "40px" }}
                />
              </div>

              <div className="flex justify-center">
                <button type="submit" disabled={loading || !slug || !name || !attendance} className="btn-primary">
                  {loading ? "Mengirim..." : "Kirim Konfirmasi"}
                </button>
              </div>
            </form></DemoOrLiveRSVP>
          )}
        </div>
      </div>
    </section>
  );
}
