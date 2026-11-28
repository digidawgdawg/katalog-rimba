import { asset } from "../lib/presentation.mjs";

export function Flourish(){return <span className="vl-flourish" aria-hidden="true"><svg viewBox="0 0 120 20" fill="none"><path d="M4 10h42m28 0h42M46 10c8-8 20-8 28 0-8 8-20 8-28 0Zm8 0 6-4 6 4-6 4Z" stroke="currentColor" strokeWidth=".65"/></svg></span>;}
export function Bloom(){return <Flourish/>;}
export function Garland(){return <img className="vl-hydrangea" src={asset("images/violette-hydrangea.webp")} width={1000} height={700} alt="" aria-hidden="true" loading="lazy" decoding="async"/>;}
export function Birds(){return <img className="vl-birds" src={asset("images/violette-birds.webp")} width={1000} height={667} alt="" aria-hidden="true" loading="lazy" decoding="async"/>;}
export function Candles(){return <span className="vl-candles" aria-hidden="true"><svg viewBox="0 0 160 80" fill="none" stroke="currentColor" strokeWidth=".8"><path d="M31 70h26m-23-4h20m-10 0V30m-4 0h8v-5h-8Zm4-5c-5-4 4-10 0-15 7 5 6 12 0 15ZM67 70h26m-23-4h20m-10 0V19m-4 0h8v-5h-8Zm4-5c-5-4 4-10 0-15 7 5 6 12 0 15ZM103 70h26m-23-4h20m-10 0V39m-4 0h8v-5h-8Zm4-5c-5-4 4-10 0-15 7 5 6 12 0 15Z"/></svg></span>;}
