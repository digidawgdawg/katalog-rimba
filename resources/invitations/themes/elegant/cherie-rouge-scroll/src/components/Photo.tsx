import { useState } from "react";
import { safeUrl } from "../lib/presentation.mjs";

export default function Photo({ src, alt, eager = false, fallback = "", className }: { src:string;alt:string;eager?:boolean;fallback?:string;className?:string }) {
  const [failed,setFailed]=useState("");const url=safeUrl(src,true);
  return url&&url!==failed ? <img className={className} src={url} alt={alt} loading={eager?"eager":"lazy"} decoding="async" onError={()=>setFailed(url)}/> : <span className={['cr-photo-empty',className].filter(Boolean).join(' ')} role="img" aria-label={alt}>{fallback||alt}</span>;
}
