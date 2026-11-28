"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Send } from "lucide-react";
import { KencanaHeading, KencanaMotion } from "@/components/shared/KencanaComposition";
import { KencanaCorners } from "@/components/shared/KencanaArt";
import { rhythmVars } from "@/lib/rhythm";

type ResponseData = { name: string; attendance: "yes" | "no"; guests: number; message: string };
export default function RSVPSection({ slug, submitResponse, mode = "catalog" }: {
  slug?: string; submitResponse?: (data: ResponseData) => Promise<void>; mode?: "catalog" | "private" | "public";
}) {
  const [name, setName] = useState(""), [attendance, setAttendance] = useState<"yes" | "no" | null>(null);
  const [guests, setGuests] = useState(1), [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false), [loading, setLoading] = useState(false);
  const [error, setError] = useState(""), [notice, setNotice] = useState("");
  const busy = useRef(false), success = useRef<HTMLDivElement>(null);
  const demo = mode === "catalog" && !slug && !submitResponse;
  const locked = mode === "private" || (!demo && !slug && !submitResponse);
  useEffect(() => { if (submitted) success.current?.focus(); }, [submitted]);
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || locked) return;
    if (!name.trim() || !attendance || !Number.isInteger(guests) || guests < 1 || guests > 10) {
      setError("Lengkapi nama, kehadiran, dan jumlah tamu (1–10 orang)."); return;
    }
    setError(""); setNotice("");
    if (demo) { setNotice("Simulasi selesai. Respons tidak dikirim atau disimpan."); return; }
    busy.current = true; setLoading(true);
    try {
      const data: ResponseData = { name: name.trim(), attendance, guests: attendance === "yes" ? guests : 1, message: message.trim() };
      if (submitResponse) await submitResponse(data);
      else {
        const response = await fetch("/api/rsvp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, ...data }) });
        if (response.status !== 201) {
          const result = await response.json().catch(() => ({})) as { message?: string };
          throw new Error(result.message || "Konfirmasi belum tersimpan. Silakan coba lagi.");
        }
      }
      setSubmitted(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Konfirmasi belum tersimpan. Silakan coba lagi.");
    } finally { busy.current = false; setLoading(false); }
  }
  return <section id="rsvp" className="snap-section flow-section ik-section ik-rsvp" style={rhythmVars("rsvp")}>
    <div className="section-shell"><KencanaMotion>
      <KencanaHeading eyebrow="Kehadiran Anda berarti">RSVP</KencanaHeading>
      <p className="ik-intro" data-kencana-reveal="copy">Sampaikan kabar kehadiran Anda dan titipkan doa untuk perjalanan kami.</p>
      <div className="ik-rsvp-panel"><KencanaCorners />
        {submitted ? <div className="ik-rsvp-success" role="status" tabIndex={-1} ref={success}><Check size={32} aria-hidden="true" /><h3>Terima Kasih</h3><p>Konfirmasi Anda telah kami terima.</p></div> : <>
          {demo && <p className="ik-form-note">Simulasi RSVP. Respons tidak dikirim atau disimpan.</p>}
          {locked && <p className="ik-form-note">Pratinjau RSVP. Konfirmasi tersedia melalui tautan undangan yang diterbitkan.</p>}
          <form onSubmit={handleSubmit} className="ik-rsvp-form" aria-busy={loading} data-kencana-reveal="copy">
            <fieldset disabled={loading || locked} className="ik-form-fields"><legend className="sr-only">Konfirmasi kehadiran</legend>
              <div className="ik-field"><label htmlFor="ik-rsvp-name">Nama lengkap</label><input id="ik-rsvp-name" name="name" autoComplete="name" value={name} onChange={event => setName(event.target.value)} placeholder="Nama Anda" required maxLength={100} /></div>
              <fieldset className="ik-attendance"><legend>Apakah Anda akan hadir?</legend><div>
                {(["yes", "no"] as const).map(value => <label key={value}><input type="radio" name="attendance" value={value} checked={attendance === value} onChange={() => setAttendance(value)} required /><span>{value === "yes" ? "Dengan senang hati" : "Maaf, berhalangan"}</span></label>)}
              </div></fieldset>
              {attendance === "yes" && <div className="ik-field"><label htmlFor="ik-rsvp-guests">Jumlah tamu, termasuk Anda</label><select id="ik-rsvp-guests" name="guests" value={guests} onChange={event => setGuests(Number(event.target.value))}>{Array.from({length:10}, (_, index) => <option key={index} value={index + 1}>{index + 1} orang</option>)}</select></div>}
              <div className="ik-field"><label htmlFor="ik-rsvp-message">Ucapan &amp; doa <span>(opsional)</span></label><textarea id="ik-rsvp-message" name="message" value={message} onChange={event => setMessage(event.target.value)} rows={4} maxLength={1000} placeholder="Tuliskan doa terbaik Anda…" /></div>
            </fieldset>
            {error && <p className="ik-form-error" role="alert">{error}</p>}
            <button type="submit" className="ik-button" disabled={loading || locked}><Send size={16} aria-hidden="true" />{loading ? "Mengirim…" : demo ? "Coba konfirmasi" : "Kirim konfirmasi"}</button>
            <p className="ik-form-status" role="status">{notice}</p>
          </form>
        </>}
      </div>
    </KencanaMotion></div>
  </section>;
}
