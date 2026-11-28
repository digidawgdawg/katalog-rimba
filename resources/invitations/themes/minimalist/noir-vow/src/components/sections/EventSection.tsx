"use client";
import { rhythmVars } from "@/lib/rhythm";
import { calendarDate } from "@/lib/calendar-date";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import type { InvitationConfig } from "@/lib/config-types";

export default function EventSection({ couple, event, sectionId }: {
  couple: InvitationConfig["couple"]; event: InvitationConfig["events"]["akad"]; index: number; sectionId: string;
}) {
  const start = calendarDate(event.startISO), end = calendarDate(event.endISO);
  const params = start && end ? new URLSearchParams({ action: "TEMPLATE", text: event.title + " — " + couple.groom.name + " & " + couple.bride.name, dates: start + "/" + end, location: event.venue + ", " + event.address }) : null;
  const maps = safeUrl(event.mapsUrl), embed = safeUrl(event.embedUrl);
  return <section style={rhythmVars(sectionId)} id={sectionId} className="snap-section flow-section reveal-scope noir-event">
    <div className="section-shell">
      <h2 data-noir-reveal="group" className="noir-title">{event.title || (sectionId === "akad" ? "Akad Nikah" : "Resepsi")}</h2>
      <div className="noir-event-date" data-noir-reveal="group" data-noir-step="1"><p>{event.day}</p><p>{event.date}</p><p>{event.time}</p></div>
      <div className="noir-event-venue" data-noir-reveal="group" data-noir-step="2"><h3>{event.venue}</h3><p>{event.address}</p></div>
      <div className="noir-event-actions" data-noir-reveal="group" data-noir-step="3">
        {maps && <a className="noir-action" href={maps} target="_blank" rel="noopener noreferrer">Petunjuk Arah ↗</a>}
        {params && <a className="noir-action noir-action-secondary" href={"https://calendar.google.com/calendar/render?" + params} target="_blank" rel="noopener noreferrer">Simpan Tanggal</a>}
      </div>
      {embed && <iframe className="noir-map" data-noir-reveal="group" src={embed} title={"Lokasi " + event.title} loading="lazy" referrerPolicy="no-referrer" />}
    </div>
  </section>;
}
