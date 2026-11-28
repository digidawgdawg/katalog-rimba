import type {ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';
export function Lace({position='top'}:{position?:'top'|'bottom'}){return <img className={`al-lace al-lace-${position}`} src={asset('amour-lace-v1')} width="1024" height="683" alt="" aria-hidden="true" loading="lazy" decoding="async"/>;}
export function Thread({draw=false}:{draw?:boolean}){return <svg className="al-thread" viewBox="0 0 360 90" fill="none" aria-hidden="true" data-al-reveal={draw?'draw':undefined}><path className="al-ink-stroke" pathLength={1} d="M-10 50c65-45 98 35 158 2 21-12 46-41 30-43-18-2-18 18-3 24 23-16 20-33 9-23-15 14-12 39 17 40 74 6 90-32 170-3" stroke="currentColor" strokeWidth=".8"/><path className="al-ink-stroke al-ink-detail" pathLength={1} d="m173 26 4 5 5-5" stroke="currentColor" strokeWidth=".9"/></svg>;}
export function Rule({className='al-rule'}:{className?:string}){return <span className={className} aria-hidden="true"><i/></span>;}
export function Heading({children,kicker}:{children:ReactNode;kicker?:string}){return <header className="al-heading">{kicker&&<p className="al-kicker" data-al-reveal="type">{kicker}</p>}<h2 data-al-reveal="type">{children}</h2><Rule/></header>;}
export function AgendaLine({rows}:{rows:number}){
  if(rows<1)return null;
  const curve=Array.from({length:rows},(_,index)=>{const y=index*120;return index%2===0?`C-6 ${y+40} 50 ${y+80} 22 ${y+120}`:`S-6 ${y+80} 22 ${y+120}`;}).join(' ');
  return <svg className="al-agenda-line" viewBox={`0 0 44 ${rows*120}`} preserveAspectRatio="none" fill="none" aria-hidden="true" data-al-reveal="draw"><path className="al-ink-stroke" pathLength={1} d={`M22 0 ${curve}`} stroke="currentColor" strokeWidth=".8" vectorEffect="non-scaling-stroke"/></svg>;
}
export function RibbonSwatch({color}:{color:string}){return <svg viewBox="0 0 64 62" aria-hidden="true" style={{color}}><path d="M32 23C10 5 1 12 10 27c3 5 13 7 22 1 10 7 22 5 25-1 8-16-3-22-25-4Z" fill="currentColor"/><path d="m27 27-9 30 9-6 5 7 6-29 8 24 7-3-10-26" fill="currentColor"/><path d="m26 25 12-1-3 8-8-1Z" fill="currentColor" stroke="var(--surface)" strokeWidth=".6"/></svg>;}
