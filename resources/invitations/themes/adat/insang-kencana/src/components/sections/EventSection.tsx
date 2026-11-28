"use client";
import { useRef, useState } from "react";
import { MapPin, ExternalLink, Calendar, X } from "lucide-react";
import { KencanaHeading, KencanaMotion } from "@/components/shared/KencanaComposition";
import { KencanaBand, KencanaCorners } from "@/components/shared/KencanaArt";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import { calendarDate } from "@/lib/calendar-date";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig } from "@/lib/config-types";

interface EventSectionProps {
  couple: InvitationConfig["couple"];
  event: InvitationConfig["events"]["akad"];
  index: number;
  sectionId: string;
}
function trustedMap(value: string) {
  const source = safeUrl(value, false);
  if (!source) return "";
  try {
    const url = new URL(source);
    return url.protocol === "https:" && ["www.google.com", "maps.google.com", "www.google.co.id"].includes(url.hostname) && /^\/maps(?:\/|$)/.test(url.pathname) ? source : "";
  } catch { return ""; }
}
export default function EventSection({ couple, event, index, sectionId }: EventSectionProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const embed = trustedMap(event.embedUrl);
  const maps = safeUrl(event.mapsUrl, false);
  const start = calendarDate(event.startISO), end = calendarDate(event.endISO);
  const calendar = start && end ? "https://calendar.google.com/calendar/render?" + new URLSearchParams({
    action: "TEMPLATE", text: event.title + " — " + couple.groom.name + " & " + couple.bride.name,
    dates: start + "/" + end, details: event.time, location: event.venue + ", " + event.address,
  }).toString() : "";
  return <section id={sectionId} className="snap-section flow-section ik-section ik-event" style={rhythmVars(sectionId)}>
    <div className="section-shell"><KencanaMotion>
      <KencanaHeading eyebrow={index === 0 ? "Janji yang disaksikan" : "Merayakan kebahagiaan"}>{event.title || (index === 0 ? "Akad Nikah" : "Resepsi")}</KencanaHeading>
      <div className="ik-event-date" data-kencana-reveal="letter">
        <KencanaCorners /><p className="ik-eyebrow">{event.day}</p><p className="ik-event-date-value">{event.date}</p>
        <KencanaBand /><p className="ik-event-time">{event.time}</p>
      </div>
      <div className="ik-event-venue" data-kencana-reveal="copy"><MapPin size={20} aria-hidden="true" /><h3>{event.venue}</h3><p>{event.address}</p></div>
      <div className="ik-event-actions" data-kencana-reveal="copy">
        {embed && <button type="button" className="ik-button" onClick={() => { setMapOpen(true); dialog.current?.showModal(); }}><MapPin size={16} aria-hidden="true" />Buka peta</button>}
        {maps && <a className="ik-button ik-button-outline" href={maps} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} aria-hidden="true" />Google Maps</a>}
        {calendar && <a className="ik-calendar-link" href={calendar} target="_blank" rel="noopener noreferrer"><Calendar size={16} aria-hidden="true" />Simpan ke kalender</a>}
      </div>
    </KencanaMotion></div>
    {embed && <dialog className="ik-map-dialog" ref={dialog} aria-label={"Lokasi " + event.title} onClose={() => setMapOpen(false)} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <header><h3>{event.venue}</h3><button type="button" aria-label="Tutup peta" onClick={() => dialog.current?.close()}><X size={20} /></button></header>
      {mapOpen && <iframe src={embed} title={"Peta " + event.venue} allowFullScreen referrerPolicy="no-referrer-when-downgrade" />}
      {maps && <a href={maps} target="_blank" rel="noopener noreferrer">Buka di Google Maps</a>}
    </dialog>}
  </section>;
}
