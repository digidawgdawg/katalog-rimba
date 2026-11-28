"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import ParallaxScene from "@/components/shared/ParallaxScene";
import BotanicalCorners from "@/components/shared/BotanicalCorners";
import FailureReport from "@/components/shared/FailureReport";
import { sceneFrame } from "@/components/shared/sceneFrame";
import { ASSET_BASE as BASE } from "@/lib/assets";

type ResponseData = { name: string; attendance: "yes" | "no"; guests: number; message: string };
type Fields = { name: string; attendance: "" | "yes" | "no"; guests: number; message: string };
type FieldErrors = Partial<Record<keyof Fields, string>>;
type Confirmation = ResponseData & { demo: boolean };
const INVALID = "Periksa kembali kolom yang ditandai.";
const RETRY = "Konfirmasi belum tersimpan. Silakan coba lagi.";

function validate(fields: Fields): FieldErrors {
  const errors: FieldErrors = {};
  if (!fields.name.trim()) { errors.name = "Tuliskan nama Anda."; }
  else if (fields.name.trim().length > 100) { errors.name = "Nama maksimal 100 karakter."; }
  if (fields.attendance !== "yes" && fields.attendance !== "no") { errors.attendance = "Pilih Hadir atau Tidak Hadir."; }
  if (fields.attendance === "yes" && (!Number.isInteger(fields.guests) || fields.guests < 1 || fields.guests > 10)) { errors.guests = "Pilih jumlah tamu antara 1 dan 10."; }
  if (fields.message.length > 1000) { errors.message = "Ucapan maksimal 1000 karakter."; }
  return errors;
}

export default function RSVPSection({ slug, submitResponse, supportWhatsapp }: { slug?: string; submitResponse?: (data: ResponseData) => Promise<void>; supportWhatsapp?: string }) {
  const [fields, setFields] = useState<Fields>({ name: "", attendance: "", guests: 1, message: "" });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedbackVersion, setFeedbackVersion] = useState(0);
  const request = useRef<"idle" | "sending" | "complete">("idle");
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const liveSlug = slug?.trim();
  const demo = !liveSlug && !submitResponse;

  useEffect(() => {
    if (feedbackVersion === 0) { return; }
    const feedback = confirmation ? successRef.current : errorRef.current;
    feedback?.focus({ preventScroll: true });
    feedback?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [confirmation, feedbackVersion]);

  function change<K extends keyof Fields>(field: K, value: Fields[K]) {
    const next = { ...fields, [field]: value };
    setFields(next);
    if (fieldErrors[field]) {
      const errors = { ...fieldErrors, [field]: validate(next)[field] };
      setFieldErrors(errors);
      if (!Object.values(errors).some(Boolean) && error === INVALID) { setError(""); }
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current !== "idle") { return; }
    const errors = validate(fields);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setError(INVALID);
      formRef.current?.querySelector<HTMLElement>('[name="' + Object.keys(errors)[0] + '"]')?.focus();
      return;
    }
    const data: ResponseData = { name: fields.name.trim(), attendance: fields.attendance as "yes" | "no", guests: fields.attendance === "yes" ? fields.guests : 1, message: fields.message.trim() };
    request.current = "sending";
    setLoading(true);
    setError("");
    try {
      if (!demo) {
        if (submitResponse) {
          await submitResponse(data);
        } else {
          let response: Response;
          try {
            response = await fetch("/api/rsvp", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ slug: liveSlug, ...data }) });
          } catch {
            throw new Error("Koneksi terputus. Periksa jaringan Anda lalu coba lagi.");
          }
          let result: { message?: unknown; errors?: Record<string, unknown> } | null = null;
          try { result = await response.json(); } catch { /* A non-JSON response still uses the HTTP status. */ }
          if (response.status !== 201) {
            const serverErrors: FieldErrors = {};
            for (const field of ["name", "attendance", "guests", "message"] as const) {
              const messages = result?.errors?.[field];
              if (Array.isArray(messages) && typeof messages[0] === "string") { serverErrors[field] = messages[0]; }
            }
            setFieldErrors(serverErrors);
            throw new Error(typeof result?.message === "string" && result.message.trim() ? result.message : RETRY);
          }
        }
      }
      request.current = "complete";
      setConfirmation({ ...data, demo });
      setFeedbackVersion(value => value + 1);
    } catch (failure) {
      setError(failure && typeof failure === "object" && "message" in failure && typeof failure.message === "string" && failure.message.trim() ? failure.message : RETRY);
      setFeedbackVersion(value => value + 1);
    } finally {
      if (request.current === "sending") { request.current = "idle"; }
      setLoading(false);
    }
  }

  return <section id="rsvp" className="snap-section warm-rsvp" aria-labelledby="warm-rsvp-title">
    <ParallaxScene layers={sceneFrame({ base: BASE, bg: BASE + "/RSVPBg.webp", variant: 1, density: "light", base_clusters: false, seam: "overhang" })} />
    <div className="paper-overlay" />
    <div className="warm-rsvp-content">
      <header className="warm-rsvp-heading" data-warm-reveal="rise">
        <p className="font-label">RSVP</p>
        <h2 id="warm-rsvp-title" className="font-display">Konfirmasi Kehadiran</h2>
      </header>
      <div className="warm-rsvp-paper" data-warm-reveal="card" data-warm-step="1">
        <BotanicalCorners />
        {confirmation ? <div ref={successRef} tabIndex={-1} className="warm-rsvp-feedback warm-rsvp-success" role="status" aria-live="polite">
          <h3 className="font-display">{confirmation.demo ? "Simulasi berhasil" : "Terima Kasih"}</h3>
          <p className="font-body">{confirmation.demo ? "Ini hanya simulasi. Respons tidak disimpan atau dikirim kepada pasangan." : confirmation.attendance === "yes" ? "Konfirmasi Anda telah kami terima untuk " + confirmation.guests + " tamu. Sampai berjumpa di hari bahagia." : "Terima kasih telah mengabarkan bahwa Anda belum dapat hadir. Doa dan ucapan Anda tetap berarti bagi kami."}</p>
        </div> : <form ref={formRef} onSubmit={handleSubmit} noValidate aria-busy={loading} className="warm-rsvp-form">
          {demo && <p className="warm-rsvp-demo font-body">Simulasi preview. Respons tidak dikirim atau disimpan.</p>}
          {error && <p ref={errorRef} tabIndex={-1} id="warm-rsvp-error" className="warm-rsvp-feedback warm-rsvp-error" role="alert">{error}</p>}
          {error && error !== INVALID && !Object.values(fieldErrors).some(Boolean) && <FailureReport section="rsvp" kind="response" whatsapp={supportWhatsapp} />}
          <fieldset className="warm-rsvp-fields" disabled={loading} aria-label="Isi konfirmasi kehadiran">
            <div className="warm-rsvp-field">
              <label htmlFor="warm-rsvp-name">Nama Tamu</label>
              <input id="warm-rsvp-name" name="name" type="text" autoComplete="name" required maxLength={100} value={fields.name} onChange={event => change("name", event.target.value)} aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? "warm-rsvp-name-error" : undefined} />
              {fieldErrors.name && <p id="warm-rsvp-name-error" className="warm-rsvp-field-error">{fieldErrors.name}</p>}
            </div>
            <fieldset className="warm-rsvp-attendance" aria-describedby={fieldErrors.attendance ? "warm-rsvp-attendance-error" : undefined}>
              <legend>Kehadiran</legend>
              <div className="warm-rsvp-choices">
                {([{ value: "yes", label: "Hadir" }, { value: "no", label: "Tidak Hadir" }] as const).map(option => <label key={option.value} className="warm-rsvp-choice" htmlFor={"warm-rsvp-" + option.value}>
                  <input id={"warm-rsvp-" + option.value} type="radio" name="attendance" value={option.value} required checked={fields.attendance === option.value} onChange={event => change("attendance", event.target.value as Fields["attendance"])} aria-invalid={Boolean(fieldErrors.attendance)} aria-describedby={fieldErrors.attendance ? "warm-rsvp-attendance-error" : undefined} />
                  <span>{option.label}</span>
                </label>)}
              </div>
              {fieldErrors.attendance && <p id="warm-rsvp-attendance-error" className="warm-rsvp-field-error">{fieldErrors.attendance}</p>}
            </fieldset>
            {fields.attendance === "yes" && <div className="warm-rsvp-field">
              <label htmlFor="warm-rsvp-guests">Jumlah Tamu (termasuk Anda)</label>
              <select id="warm-rsvp-guests" name="guests" value={fields.guests} onChange={event => change("guests", Number(event.target.value))} aria-invalid={Boolean(fieldErrors.guests)} aria-describedby={fieldErrors.guests ? "warm-rsvp-guests-error" : undefined}>
                {Array.from({ length: 10 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1} tamu</option>)}
              </select>
              {fieldErrors.guests && <p id="warm-rsvp-guests-error" className="warm-rsvp-field-error">{fieldErrors.guests}</p>}
            </div>}
            <div className="warm-rsvp-field">
              <label htmlFor="warm-rsvp-message">Ucapan <span>(opsional)</span></label>
              <textarea id="warm-rsvp-message" name="message" rows={3} maxLength={1000} value={fields.message} onChange={event => change("message", event.target.value)} aria-invalid={Boolean(fieldErrors.message)} aria-describedby={fieldErrors.message ? "warm-rsvp-message-error" : undefined} />
              {fieldErrors.message && <p id="warm-rsvp-message-error" className="warm-rsvp-field-error">{fieldErrors.message}</p>}
            </div>
            <button className="warm-rsvp-submit" type="submit" disabled={loading}>{loading ? "Mengirim..." : demo ? "Coba Konfirmasi" : "Kirim Konfirmasi"}</button>
          </fieldset>
        </form>}
      </div>
    </div>
  </section>;
}
