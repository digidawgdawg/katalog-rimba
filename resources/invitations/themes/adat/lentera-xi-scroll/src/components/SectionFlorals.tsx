import { asset } from "../lib/presentation.mjs";

export default function SectionFlorals({ sectionId }: { sectionId: string }) {
  const flower = asset("images/plum-photo-corner-v2.webp");
  return <div className="lx-section-florals" data-chinese-florals={sectionId} aria-hidden="true">
    <span className="lx-floral-bough lx-floral-bough-start"><img src={flower} alt="" width={480} height={480} loading="lazy" decoding="async" /></span>
    <span className="lx-floral-bough lx-floral-bough-end"><img src={flower} alt="" width={480} height={480} loading="lazy" decoding="async" /></span>
    {[0,1,2,3,4,5].map(index => <span className="lx-floral-drift" key={index}>
      <svg className="lx-floral-petal" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {index % 3 === 0 ? <><g>{[0,72,144,216,288].map(angle => <ellipse key={angle} cx="12" cy="7" rx="3.4" ry="5" transform={`rotate(${angle} 12 12)`} />)}</g><circle className="lx-floral-pollen" cx="12" cy="12" r="2" /></> : <path d="M11 3C1 5 1 16 10 22c10-4 12-15 1-19Z" />}
      </svg>
    </span>)}
  </div>;
}
