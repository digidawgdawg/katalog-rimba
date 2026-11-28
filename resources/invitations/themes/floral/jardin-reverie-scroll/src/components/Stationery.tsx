import type {ReactNode} from 'react';
export function Heading({children,kicker}:{children:ReactNode;kicker?:string}){return <header className="jr-heading" data-jr-reveal="heading">{kicker&&<p className="jr-kicker">{kicker}</p>}<h2>{children}</h2></header>;}
export function Divider(){return <span className="jr-divider" aria-hidden="true"/>;}
export function GuestIcon({kind}:{kind:'transport'|'accommodation'|'note'}){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d={kind==='transport'?'M3 15v-5l3-6h12l3 6v5ZM3 10h18M5 15v4m14-4v4M6 12h2m8 0h2':kind==='accommodation'?'M2 20V5m0 10h20v5m-20-9h20v4M5 8h5v3m3-3h7v3':'M4 3h16v18H4Zm4 5h8M8 12h8m-8 4h5'}/></svg>;}
export function GiftIcon(){return <svg className="jr-gift-icon" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth=".9" aria-hidden="true"><path d="M7 17h26v17H7Zm-2-6h30v6H5Zm15 0v23M20 11C7 13 9-2 17 5l3 6Zm0 0C33 13 31-2 23 5l-3 6Z"/></svg>;}
