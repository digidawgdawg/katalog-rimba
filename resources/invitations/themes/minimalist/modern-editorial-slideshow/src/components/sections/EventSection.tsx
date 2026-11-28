import { useEffect, useState } from "react";
import type { InvitationConfig, Locale, WeddingEvent } from "../../lib/config-types";
import { calendarUrl, copy, countdown, formatDate, safeUrl } from "../../lib/presentation.mjs";
import { Botanical, Paper, SectionHeading } from "../Stationery";

export default function EventSection({ event, couple, locale, reception = false }: { event: WeddingEvent; couple: InvitationConfig["couple"]; locale: Locale; reception?: boolean }) {
  const t = copy[locale];
  const [remaining, setRemaining] = useState<number[] | null>(null);
  useEffect(() => {
    const update = () => setRemaining(countdown(event.startISO));
    update(); const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [event.startISO]);
  const maps = safeUrl(event.mapsUrl);
  const calendar = calendarUrl(event, couple);
  return <div className="editorial-content event-content"><SectionHeading label={reception ? t.resepsi : t.akad} title={locale === "en" ? "We saved you a date." : "Hari yang kami nantikan."}/>
    <Paper className="event-paper"><Botanical/><h2>{reception ? t.resepsi : (locale === "en" ? "Wedding ceremony" : event.title || "Akad Nikah")}</h2><p className="event-date">{formatDate(event.startISO, locale)}</p><p>{event.time}</p><div className="event-address"><strong>{event.venue}</strong>{event.address && <p>{event.address}</p>}</div>{maps && <a className="editorial-button" href={maps} target="_blank" rel="noopener noreferrer">{t.location} ↗</a>}</Paper>
    {!reception && remaining && <div className="editorial-countdown" aria-label={locale === "en" ? "Time until the ceremony" : "Waktu menuju akad"}>{remaining.map((value, index) => <div key={index}><span>{String(value).padStart(2, "0")}</span><small>{[t.days, t.hours, t.minutes, t.seconds][index]}</small></div>)}</div>}
    {calendar && <a className="editorial-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{t.calendar} ↗</a>}
  </div>;
}
