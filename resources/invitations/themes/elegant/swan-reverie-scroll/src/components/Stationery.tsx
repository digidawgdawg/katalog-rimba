import type {CSSProperties,ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';

type LakeDecorKind='bough'|'lilies'|'swans';
/**
 * The cover's painted lake carried through the reader: an olive bough, floating lilies or a pair of swans.
 * Scroll position drives each arrival in CSS; the shared entrance engine leaves these layers alone.
 */
export function LakeDecor({kind,side='left'}:{kind:LakeDecorKind;side?:'left'|'right'}){
  if(kind==='swans')return <div className="sr-decor sr-decor-swans" data-motion-authored aria-hidden="true">
    <span className="sr-decor-swan sr-decor-swan-left"><img src={asset('refresh/swan-left-v2')} width="600" height="340" alt="" loading="lazy" decoding="async"/></span>
    <span className="sr-decor-swan sr-decor-swan-right"><img src={asset('refresh/swan-right-v2')} width="600" height="318" alt="" loading="lazy" decoding="async"/></span>
    <span className="sr-decor-water"/>
  </div>;
  const source=kind==='bough'?asset('refresh/olive-crown-v2'):asset('refresh/lilies-v2');
  return <div className={`sr-decor sr-decor-${kind} sr-decor-${side}`} data-motion-authored aria-hidden="true"><span className="sr-decor-art"><img src={source} width="900" height={kind==='bough'?540:576} alt="" loading="lazy" decoding="async"/></span></div>;
}
/** Image layers that CSS paints as a section backdrop, kept as variables so the bundle resolves their URLs. */
export function lakeBackdrop(name:string):CSSProperties{return {['--sr-backdrop' as string]:`url(${asset(name)})`};}
export function SwanDivider(){return <svg className="sr-swans" viewBox="0 0 240 90" fill="none" aria-hidden="true" data-sr-reveal="draw"><g stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
  <path className="sr-ink-stroke sr-swan-left" d="M13 67c17 15 43 14 56-1 5-6 14-8 21-9-11-9-20-6-30-1 17-16 14-33 21-41 11-13 27 2 14 14l-7 6 13 2-9-7" pathLength="1"/>
  <path className="sr-ink-stroke sr-swan-right" d="M227 67c-17 15-43 14-56-1-5-6-14-8-21-9 11-9 20-6 30-1-17-16-14-33-21-41-11-13-27 2-14 14l7 6-13 2 9-7" pathLength="1"/>
  <path className="sr-ink-stroke sr-swan-water-left" d="M20 82h72" pathLength="1"/>
  <path className="sr-ink-stroke sr-swan-water-right" d="M220 82h-72" pathLength="1"/>
  <path className="sr-ink-stroke sr-swan-heart" d="M109 50c-12-12 1-20 11-8 10-12 23-4 11 8l-11 11Z" pathLength="1"/>
</g></svg>;}
export function Heading({children,kicker}:{children:ReactNode;kicker?:string}){return <header className="sr-heading" data-sr-reveal="type">{kicker&&<p className="sr-kicker">{kicker}</p>}<h2>{children}</h2><span className="sr-rule" data-sr-reveal="rule" aria-hidden="true"><i/></span></header>;}
export function RibbonSwatch({color}:{color:string}){return <svg viewBox="0 0 64 62" aria-hidden="true" style={{color}}><path d="M32 23C10 5 1 12 10 27c3 5 13 7 22 1 10 7 22 5 25-1 8-16-3-22-25-4Z" fill="currentColor"/><path d="m27 27-9 30 9-6 5 7 6-29 8 24 7-3-10-26" fill="currentColor"/><path d="m26 25 12-1-3 8-8-1Z" fill="currentColor" stroke="var(--surface)" strokeWidth=".6"/></svg>;}
