import { asset } from "../lib/presentation.mjs";

export function Snowflake(){return <span className="fg-snowflake" aria-hidden="true"><svg viewBox="0 0 60 60" fill="none" stroke="currentColor" strokeWidth=".8"><path d="M30 5v50M8.4 17.5l43.2 25M8.4 42.5l43.2-25M23 11l7 7 7-7M23 49l7-7 7 7M10 26l10-3-2-10M50 34l-10 3 2 10M18 47l2-10-10-3M42 13l-2 10 10 3"/><path d="m30 23 6 3.5v7L30 37l-6-3.5v-7Z"/></svg></span>;}
export function Flourish(){return <span className="fg-flourish" aria-hidden="true"><i/><Snowflake/><i/></span>;}
export function Garland(){return <img className="fg-posy" src={asset("images/givre-ivory-posy-v3.webp")} width={700} height={700} alt="" aria-hidden="true" loading="lazy" decoding="async"/>;}
export function FloralGarland(){return <img className="fg-floral-garland" src={asset("images/givre-floral-garland-v3.webp")} width={1200} height={400} alt="" aria-hidden="true" loading="lazy" decoding="async"/>;}
export function Sprig(){return <img className="fg-sprig" src={asset("images/givre-sprig.webp")} width={1000} height={333} alt="" aria-hidden="true" loading="lazy" decoding="async"/>;}
export function CoverBotanicals(){return <div className="fg-cover-botanicals" aria-hidden="true">
  <div className="fg-cover-flower fg-cover-canopy"><div className="fg-flower-arrival"><img className="fg-flower-breeze" src={asset("images/givre-orchid-canopy-v2.webp")} width={1200} height={800} alt="" decoding="async" fetchPriority="high"/></div></div>
  <div className="fg-cover-flower fg-cover-garden"><div className="fg-flower-arrival"><img className="fg-flower-breeze" src={asset("images/givre-orchid-garden-v2.webp")} width={1200} height={800} alt="" decoding="async"/></div></div>
</div>;}
