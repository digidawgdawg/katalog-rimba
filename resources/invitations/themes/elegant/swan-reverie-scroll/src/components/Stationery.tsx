import type {ReactNode} from 'react';
export function Botanical({position='top'}:{position?:'top'|'bottom'}){return <svg className={`sr-botanical sr-botanical-${position}`} viewBox="0 0 360 110" fill="none" aria-hidden="true"><g stroke="currentColor" strokeWidth=".8"><path d="M4 108C20 54 55 20 110 8M356 108C340 54 305 20 250 8"/><path d="M20 74C-3 45 11 31 29 56M37 49C23 19 40 10 49 33M65 25C62 4 78-1 82 15M26 68C55 69 66 51 43 49M49 39C76 40 89 23 68 23M340 74C363 45 349 31 331 56M323 49C337 19 320 10 311 33M295 25C298 4 282-1 278 15M334 68C305 69 294 51 317 49M311 39C284 40 271 23 292 23"/></g></svg>;}
export function SwanDivider(){return <svg className="sr-swans" viewBox="0 0 240 90" fill="none" aria-hidden="true" data-sr-reveal="draw"><g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
  <path className="sr-ink-stroke sr-swan-left" d="M13 67c17 15 43 14 56-1 5-6 14-8 21-9-11-9-20-6-30-1 17-16 14-33 21-41 11-13 27 2 14 14l-7 6 13 2-9-7" pathLength="1"/>
  <path className="sr-ink-stroke sr-swan-right" d="M227 67c-17 15-43 14-56-1-5-6-14-8-21-9 11-9 20-6 30-1-17-16-14-33-21-41-11-13-27 2-14 14l7 6-13 2 9-7" pathLength="1"/>
  <path className="sr-ink-stroke sr-swan-water-left" d="M20 82h72" pathLength="1"/>
  <path className="sr-ink-stroke sr-swan-water-right" d="M220 82h-72" pathLength="1"/>
  <path className="sr-ink-stroke sr-swan-heart" d="M109 50c-12-12 1-20 11-8 10-12 23-4 11 8l-11 11Z" pathLength="1"/>
</g></svg>;}
export function Heading({children,kicker}:{children:ReactNode;kicker?:string}){return <header className="sr-heading" data-sr-reveal="type">{kicker&&<p className="sr-kicker">{kicker}</p>}<h2>{children}</h2><span className="sr-rule" data-sr-reveal="rule" aria-hidden="true"><i/></span></header>;}
export function RibbonSwatch({color}:{color:string}){return <svg viewBox="0 0 64 62" aria-hidden="true" style={{color}}><path d="M32 23C10 5 1 12 10 27c3 5 13 7 22 1 10 7 22 5 25-1 8-16-3-22-25-4Z" fill="currentColor"/><path d="m27 27-9 30 9-6 5 7 6-29 8 24 7-3-10-26" fill="currentColor"/><path d="m26 25 12-1-3 8-8-1Z" fill="currentColor" stroke="var(--surface)" strokeWidth=".6"/></svg>;}
