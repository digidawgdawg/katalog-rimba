import type { Locale } from "../lib/config-types";
import BotanicalSpray from "./BotanicalSpray";

export default function SectionFlorals({ sectionId }: { sectionId: string }) {
  return <div className="eb-section-florals" data-emerald-florals={sectionId} aria-hidden="true">
    <span className="eb-floral-bough eb-floral-bough-start"><BotanicalSpray/></span>
    <span className="eb-floral-bough eb-floral-bough-end"><BotanicalSpray/></span>
    {[0,1,2,3,4,5].map(index => <span className="eb-floral-drift" key={index}>
      <svg className="eb-floral-petal" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {index % 3 === 0 ? <><g>{[0,72,144,216,288].map(angle => <ellipse key={angle} cx="12" cy="7" rx="3.4" ry="5" transform={`rotate(${angle} 12 12)`} />)}</g><circle className="eb-floral-pollen" cx="12" cy="12" r="2" /></> : <path d="M11 3C1 5 1 16 10 22c10-4 12-15 1-19Z" />}
      </svg>
    </span>)}
  </div>;
}

export function FloralMotionToggle({ paused, locale, onToggle }: { paused: boolean; locale: Locale; onToggle: () => void }) {
  const label = locale === "id" ? paused ? "Lanjutkan animasi dekorasi" : "Jeda animasi dekorasi" : paused ? "Resume decorative motion" : "Pause decorative motion";
  return <button type="button" className="eb-floral-toggle" aria-label={label} aria-pressed={paused} title={label} onClick={onToggle}>
    <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden="true">
      <path d="M12 8C5-5 0 8 8 11-6 15 6 24 10 16c3 14 15 5 7-1 14-3 4-15-3-7C18-3 6-2 12 8Z" /><circle cx="12" cy="12" r="2.3" />
    </svg>
    {paused && <span className="eb-floral-paused" aria-hidden="true" />}
    <span className="eb-floral-toggle-label">{locale === "id" ? "Animasi dekorasi" : "Decorative motion"}</span>
  </button>;
}
