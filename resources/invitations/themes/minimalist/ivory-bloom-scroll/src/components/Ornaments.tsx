import type { InvitationConfig } from "../lib/config-types";

export function Monogram({ couple }: { couple: InvitationConfig["couple"] }) {
  return <span className="iv-monogram" aria-hidden="true"><span>{couple.bride.name.slice(0,1)}</span><i/><span>{couple.groom.name.slice(0,1)}</span></span>;
}

export function Bloom({ className = "" }: { className?: string }) {
  return <svg className={`iv-bloom ${className}`} viewBox="0 0 130 180" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d="M67 170C64 134 74 118 62 92S43 43 65 14M64 140C38 132 28 109 31 87C52 102 61 116 64 140ZM66 115C88 105 99 82 97 60C78 79 68 93 66 115ZM59 78C37 70 30 51 34 34C52 48 59 62 59 78Z"/><path d="M65 14C51 10 42 15 47 27C56 44 72 44 82 28C88 18 79 11 65 14ZM65 14C66 32 68 39 64 49M53 170h27"/><path d="M72 149C87 133 107 127 115 128C107 148 89 155 67 157"/></svg>;
}

export function Flourish() {
  return <svg className="iv-flourish" viewBox="0 0 110 12" fill="none" stroke="currentColor" aria-hidden="true"><path d="M0 6H43M67 6h43M43 6l12-4 12 4-12 4-12-4Z"/></svg>;
}

/** Decorative architecture, not a photograph or a claim about the customer's venue. */
export function VenueSketch() {
  return <svg className="iv-venue-sketch" viewBox="0 0 360 190" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d="M24 165h312M67 152h228M94 146V71l86-26 86 26v75M88 72h184M107 86h146M107 135h146M107 149h146M165 147v-35a15 15 0 0 1 30 0v35M176 112v35M119 91v30h20V91h-20ZM221 91v30h20V91h-20ZM132 91v30M231 91v30M155 72V56M205 72V56M51 146v-40M47 133c-22-21-10-50 6-60 18 23 20 45 0 61M307 147V83M304 129c-16-18-16-51 5-73 18 27 18 56 3 74M35 155c8-18 19-18 28 0M278 153c14-22 24-22 36 0M150 165h60M140 175h80"/><path d="M17 175c15-5 20-5 38 0M301 174c21-6 24-6 44-1"/></svg>;
}
