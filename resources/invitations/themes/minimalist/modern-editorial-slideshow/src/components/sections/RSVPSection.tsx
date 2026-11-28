import { useRef, useState } from "react";
import type { Locale, RendererMode, ResponseData } from "../../lib/config-types";
import { copy } from "../../lib/presentation.mjs";
import { Paper, Seal, SectionHeading } from "../Stationery";

export default function RSVPSection({ locale, mode, guest, submitResponse }: { locale: Locale; mode: RendererMode; guest: string; submitResponse: (data: ResponseData) => Promise<void> }) {
  const t = copy[locale];
  const [name, setName] = useState(guest);
  const [attendance, setAttendance] = useState<"yes" | "no">("yes");
  const [guests, setGuests] = useState(1);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "pending" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const submitting = useRef(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode !== "public" || submitting.current || status === "saved") return;
    submitting.current = true; setStatus("pending"); setError("");
    try {
      await submitResponse({ name: name.trim(), attendance, guests: attendance === "yes" ? guests : 1, message: message.trim() });
      setStatus("saved");
    } catch { setStatus("error"); setError(t.failed); }
    finally { submitting.current = false; }
  }
  return <div className="editorial-content rsvp-content"><Seal initials="R"/><SectionHeading label="RSVP" title={locale === "en" ? "A seat, just for you." : "Satu tempat, untuk Anda."}/>
    <Paper><form onSubmit={submit} aria-busy={status === "pending"}>
      <fieldset disabled={status === "pending" || status === "saved"}>
        <label htmlFor="rsvp-name">{t.name}</label><input id="rsvp-name" name="name" autoComplete="name" required maxLength={100} value={name} onChange={event => setName(event.target.value)}/>
        <label htmlFor="rsvp-attendance">{t.attendance}</label><select id="rsvp-attendance" name="attendance" value={attendance} onChange={event => setAttendance(event.target.value as "yes" | "no")}><option value="yes">{t.yes}</option><option value="no">{t.no}</option></select>
        {attendance === "yes" && <><label htmlFor="rsvp-guests">{t.guests}</label><input id="rsvp-guests" name="guests" type="number" min={1} max={10} required value={guests} onChange={event => setGuests(Number(event.target.value))}/></>}
        <label htmlFor="rsvp-message">{t.message}</label><textarea id="rsvp-message" name="message" rows={3} maxLength={1000} value={message} onChange={event => setMessage(event.target.value)}/>
        <button type="submit" className="editorial-button" disabled={mode !== "public"}>{status === "pending" ? t.sending : t.send}</button>
      </fieldset>
      {mode !== "public" && <p className="form-note">{t.preview}</p>}
      <p role={status === "error" ? "alert" : "status"} className="form-feedback">{status === "saved" ? t.saved : error}</p>
    </form></Paper>
  </div>;
}
