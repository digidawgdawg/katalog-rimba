"use client";

import { calendarDate } from "@/lib/calendar-date";

import { useRef, useState } from "react";
import { ExternalLink, X } from "lucide-react";
import ParallaxScene from "@/components/shared/ParallaxScene";
import { sceneFrame } from "@/components/shared/sceneFrame";
import type { InvitationConfig } from "@/lib/config-types";

import { ASSET_BASE as BASE, hideOnError } from "@/lib/assets";

interface EventSectionProps {
  couple: InvitationConfig["couple"];
  event: {
    title: string;
    day: string;
    date: string;
    time: string;
    venue: string;
    address: string;
    mapsUrl: string;
    embedUrl: string;
    startISO: string;
    endISO: string;
  };
  index: number;
  sectionId: string;
}

export default function EventSection({ couple, event, index, sectionId }: EventSectionProps) {
  const isAkad = index === 0;
  const [mapInteractive, setMapInteractive] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const [dateNum, dateMonth, dateYear] = event.startISO ? event.date.split(" ") : ["--", "Tanggal menyusul", ""];

  const bgAsset = isAkad
    ? `${BASE}/CincinEmas.webp`
    : `${BASE}/TempatPernikahan.webp`;

  const sceneBg = isAkad ? `${BASE}/AkadBg.webp` : `${BASE}/ResepsiBg.webp`;
  const sceneArch = isAkad ? `${BASE}/AkadArch.webp` : `${BASE}/ResepsiArch.webp`;

  const calendarUrl = (() => {
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: `${event.title} — ${couple.groom.name} & ${couple.bride.name}`,
      dates: `${calendarDate(event.startISO)}/${calendarDate(event.endISO)}`,
      details: `Anda diundang ke ${event.title} pernikahan ${couple.groom.name} & ${couple.bride.name}.\n\n${event.time} WIB`,
      location: `${event.venue}, ${event.address}`,
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  })();

  return (
    <section
      ref={sectionRef}
      id={sectionId}
      className="snap-section"
      style={{ background: "transparent" }}
    >
      {/* Painterly sakura scene — dense frame assembled piece-by-piece (sceneFrame).
          Akad uses kit v1, Resepsi v2 so the two events don't look identical.
          No top frame: the previous section's garland hangs over this seam;
          our own bottom band overhangs into the next section the same way. */}
      <ParallaxScene
        layers={sceneFrame({
          base: BASE,
          bg: sceneBg,
          arch: sceneArch,
          variant: isAkad ? 0 : 1,
          density: "full",
          topFrame: false,
          seam: "overhang",
        })}
      />

      <div className="paper-overlay" />

      {/* Resepsi — top-right gradient accent */}
      {!isAkad && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: "radial-gradient(ellipse 60% 40% at 80% 20%, rgba(212,160,86,0.08) 0%, transparent 60%)", zIndex: 0 }}
        />
      )}

      {/* Radial glow */}
      <div
        className="absolute pointer-events-none"
        style={{ top: "22%", left: "50%", transform: "translateX(-50%)", width: "clamp(160px, 50cqw, 240px)", height: "clamp(160px, 50cqw, 240px)", borderRadius: "50%", background: "radial-gradient(circle, rgba(192,120,48,0.07) 0%, transparent 70%)", zIndex: 1 }}
      />

      {/* Legibility scrim — z 6 sits above the seam garland (z 5) but below the
          content (z 10), lifting the label/date off the dense florals the same
          way the Cover does. Fades out before the framed edges so the flowers
          stay rich at the borders. */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ zIndex: 6, background: "radial-gradient(ellipse 86% 60% at 50% 40%, rgba(250,247,242,0.66) 0%, rgba(250,247,242,0.32) 48%, rgba(250,247,242,0) 74%)" }}
      />

      {/* Roman numeral watermark */}
      <div
        className="absolute font-display select-none pointer-events-none"
        style={{ fontSize: "clamp(120px, 35cqw, 220px)", fontWeight: 400, fontStyle: "italic", color: "rgba(192,120,48,0.025)", bottom: "5%", right: "-2%", lineHeight: 1, letterSpacing: "-0.05em", zIndex: 1 }}
      >
        {isAkad ? "I" : "II"}
      </div>

      <div
        className="relative z-10 flex flex-col items-center w-full max-w-[400px] mx-auto px-8"
        style={{ gap: "clamp(7px, 1.8vh, 13px)", paddingTop: "clamp(48px, 10svh, 80px)", paddingBottom: "calc(clamp(10px, 2vh, 18px) + 52px)" }}
      >
        {/* Label */}
        <div data-warm-reveal={isAkad ? "left" : "right"} data-warm-step="0" className="flex flex-col items-center gap-2">
          {/* Deep copper, not runtime --gold (light #C07830 from the config
              theme vars) — the label sits inside the seam-garland zone and the
              light gold disappears into the pink florals. */}
          {/* Judul memakai gaya yang sama dengan judul tema Dress Code
              ("Warm Earth Tones"): Playfair Display italic besar. */}
          <p className="font-display" style={{ fontSize: "clamp(26px, 7.5cqw, 40px)", fontWeight: 400, fontStyle: "italic", lineHeight: 1.1, color: "var(--gold-deep)", textShadow: "0 1px 3px rgba(250,247,242,0.98), 0 2px 14px rgba(250,247,242,1), 0 0 7px rgba(250,247,242,0.9)" }}>
            {isAkad ? "Akad Nikah" : "Resepsi"}
          </p>
          <div data-warm-reveal={isAkad ? "left" : "right"} data-warm-step="1"
            className="copper-divider"
            style={{ width: 40, transformOrigin: isAkad ? "left" : "right" }}
          />
        </div>

        {/* Date hero with animated SVG ring */}
        <div
          className="flex flex-col items-center"
        >
          {/* Day — above the date number */}
          <p className="font-display" style={{ color: "var(--text-muted)", fontSize: "clamp(13px, 3.5cqw, 16px)", fontStyle: "italic", letterSpacing: "0.12em", marginBottom: "clamp(2px, 0.5vh, 4px)", textShadow: "0 1px 5px rgba(250,247,242,0.95), 0 0 10px rgba(250,247,242,0.85)" }}>{event.day}</p>

          {/* Date number */}
          <div data-warm-reveal={isAkad ? "left" : "right"} data-warm-step="2"
            style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "clamp(1px, 0.4vh, 4px) 0" }}
          >
            <span className="font-display text-copper-gradient" style={{ fontSize: "clamp(54px, 16cqw, 84px)", fontWeight: 400, lineHeight: 0.9 }}>{dateNum}</span>
          </div>

          {/* Month · Year — below the date */}
          <p className="font-display" style={{ color: "var(--gold-dim)", fontSize: "clamp(11px, 3cqw, 14px)", letterSpacing: "0.26em", textTransform: "uppercase", marginTop: "clamp(2px, 0.5vh, 4px)", textShadow: "0 1px 5px rgba(250,247,242,0.95), 0 0 10px rgba(250,247,242,0.85)" }}>{dateMonth} · {dateYear}</p>
        </div>

        {/* Ornamental divider */}
        <div data-warm-reveal={isAkad ? "left" : "right"} data-warm-step="0" className="flex items-center w-full" style={{ gap: 10 }}>
          <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, transparent, var(--gold-dim))", opacity: 0.4 }} />
          <img src={bgAsset} alt="" loading="lazy" decoding="async" onError={hideOnError} style={{ width: 22, height: 22, objectFit: "contain", opacity: 0.55, flexShrink: 0 }} />
          <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, var(--gold-dim), transparent)", opacity: 0.4 }} />
        </div>

        {/* Venue card with corner ornaments */}
        <div data-warm-reveal={isAkad ? "left" : "right"} data-warm-step="1"
          className="flex flex-col items-center text-center w-full"
          style={{ position: "relative", gap: 7, padding: "clamp(9px, 2vh, 13px) clamp(14px, 4cqw, 20px)", background: "rgba(250,247,242,0.62)", backdropFilter: "blur(2px)", border: "1px solid var(--border)" }}
        >
          <div className="corner-ornament tl" />
          <div className="corner-ornament tr" />
          <div className="corner-ornament bl" />
          <div className="corner-ornament br" />
          <p className="font-label" style={{ fontSize: "11px", letterSpacing: "0.14em", color: "var(--text-muted)", borderBottom: "1px solid var(--border)", paddingBottom: 6, width: "100%" }}>{event.time}</p>
          <p className="font-display" style={{ color: "var(--text)", fontSize: "clamp(15px, 4.5cqw, 20px)", fontWeight: 400, fontStyle: "italic", letterSpacing: "0.04em", lineHeight: 1.2 }}>{event.venue}</p>
          <div className="flex items-start justify-center gap-2" style={{ marginTop: 2 }}>
            <img src={`${BASE}/LocationPin.webp`} alt="" loading="lazy" decoding="async" onError={hideOnError} style={{ width: 14, height: 14, objectFit: "contain", opacity: 0.75, flexShrink: 0, marginTop: 1 }} />
            <p className="font-label" style={{ color: "var(--text-muted)", fontSize: "11px", lineHeight: 1.5 }}>{event.address}</p>
          </div>
        </div>

        {/* Inline interactive map */}
        {event.embedUrl && (<div data-warm-reveal={isAkad ? "left" : "right"} data-warm-step="2"
          className="w-full"
          style={{ border: "1px solid var(--border)", position: "relative", overflow: "hidden" }}
        >
          <div style={{ position: "absolute", top: 0, left: 0, width: 20, height: 20, zIndex: 10, pointerEvents: "none" }}>
            <svg width="20" height="20"><path d="M0 20 L0 0 L20 0" stroke="var(--gold)" strokeWidth="0.8" fill="none" opacity="0.5"/></svg>
          </div>
          <div style={{ position: "absolute", bottom: 0, right: 0, width: 20, height: 20, zIndex: 10, pointerEvents: "none" }}>
            <svg width="20" height="20"><path d="M20 0 L20 20 L0 20" stroke="var(--gold)" strokeWidth="0.8" fill="none" opacity="0.5"/></svg>
          </div>

          <iframe
            src={event.embedUrl}
            width="100%"
            height="200"
            style={{
              border: 0,
              display: "block",
              filter: "sepia(25%) saturate(0.85) brightness(1.02) contrast(0.95)",
              pointerEvents: mapInteractive ? "auto" : "none",
            }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title={`Lokasi ${event.title}`}
          />

          {!mapInteractive && (
            <div
              onClick={() => setMapInteractive(true)}
              role="button"
              aria-label="Aktifkan peta interaktif"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && setMapInteractive(true)}
              style={{ position: "absolute", inset: 0, zIndex: 20, cursor: "pointer", display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 10 }}
            >
              <span style={{ fontFamily: "var(--font-inter), sans-serif", fontSize: "9px", letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--text-dim)", background: "rgba(250,247,242,0.88)", padding: "4px 10px", backdropFilter: "blur(4px)" }}>
                Ketuk untuk menggeser
              </span>
            </div>
          )}

          {mapInteractive && (
            <button
              onClick={() => setMapInteractive(false)}
              aria-label="Selesai"
              style={{ position: "absolute", top: 8, right: 8, zIndex: 20, display: "flex", alignItems: "center", gap: 4, fontFamily: "var(--font-inter), sans-serif", fontSize: "9px", letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--gold-dim)", background: "rgba(250,247,242,0.92)", border: "1px solid rgba(192,120,48,0.3)", padding: "4px 10px", cursor: "pointer", backdropFilter: "blur(4px)" }}
            >
              <X size={10} />
              Selesai
            </button>
          )}
        </div>)}

        {/* Action links */}
        <div data-warm-reveal={isAkad ? "left" : "right"} data-warm-step="0" className="flex items-center justify-center">
          {event.mapsUrl && (<a href={event.mapsUrl} target="_blank" rel="noopener noreferrer" className="event-action-link flex items-center gap-2 transition-colors duration-300 font-label" style={{ color: "var(--gold-deep)", fontSize: "10px", fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase", padding: "6px 16px", borderRight: "1px solid var(--border)", textShadow: "0 1px 5px rgba(250,247,242,0.95), 0 0 10px rgba(250,247,242,0.85)" }}>
            <ExternalLink size={10} />
            Maps
          </a>)}
          {event.startISO && event.endISO && (<a href={calendarUrl} target="_blank" rel="noopener noreferrer" className="event-action-link flex items-center gap-2 transition-colors duration-300 font-label" style={{ color: "var(--gold-deep)", fontSize: "10px", fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase", padding: "6px 16px", textShadow: "0 1px 5px rgba(250,247,242,0.95), 0 0 10px rgba(250,247,242,0.85)" }}>
            <img src={`${BASE}/Calendar.webp`} alt="" loading="lazy" decoding="async" onError={hideOnError} style={{ width: 12, height: 12, objectFit: "contain", opacity: 0.8 }} />
            Kalender
          </a>)}
        </div>
      </div>
    </section>
  );
}
