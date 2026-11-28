import type {ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';
export function Bow({className=''}:{className?:string}){return <img className={`lv-bow ${className}`} src={asset('cocoa-ribbon-v1')} width="512" height="512" alt="" aria-hidden="true" decoding="async"/>;}
export function Thread(){return <svg className="lv-thread" viewBox="0 0 320 130" fill="none" aria-hidden="true"><path d="M-12 95C44 94 53 35 102 54c49 20 24 75 4 48-19-25 20-40 50-40 35 0 38 41 65 35 26-7 13-47-9-43-29 5-2 34 37 32 39-1 55-46 88-47" stroke="currentColor" strokeWidth=".8"/></svg>;}
export function Heading({children,kicker}:{children:ReactNode;kicker?:string}){return <header className="lv-heading" data-lv-reveal="type">{kicker&&<p className="lv-kicker">{kicker}</p>}<h2>{children}</h2><span className="lv-rule" aria-hidden="true"/></header>;}
