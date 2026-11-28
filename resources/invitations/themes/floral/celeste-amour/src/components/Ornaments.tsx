import type { InvitationConfig } from "../lib/config-types";
import { asset } from "../lib/presentation.mjs";
import BotanicalArt from "./BotanicalArt";

export function Flourish(){return <span className="ca-flourish" aria-hidden="true"><svg viewBox="0 0 120 20" fill="none"><path d="M8 11c24-9 34 7 52-1 17-8 28 7 52-1M60 10c-5-6-11-6-12-4 1 4 8 5 12 4Zm0 0c5-6 11-6 12-4-1 4-8 5-12 4ZM37 10c-3-5-7-5-8-3 1 3 5 4 8 3Zm46 0c3-5 7-5 8-3-1 3-5 4-8 3Z" stroke="currentColor" strokeWidth=".8"/></svg></span>;}
export function Bloom(){return <Flourish/>;}
export function Garland(){return <BotanicalArt className="ca-garland"/>;}
export function Cherub(){return <span className="ca-cherub" data-celeste-ambient aria-hidden="true"><img src={asset("images/refresh-v2/cherub.webp")} width={660} height={440} alt="" loading="lazy" decoding="async"/></span>;}
export function Monogram({couple}:{couple:InvitationConfig["couple"]}){return <span className="ca-monogram" aria-hidden="true"><span>{couple.bride.name.trim().slice(0,1)}</span><em>&amp;</em><span>{couple.groom.name.trim().slice(0,1)}</span></span>;}
