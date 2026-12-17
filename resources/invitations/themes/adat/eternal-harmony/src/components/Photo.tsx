import { useState, type ReactNode } from "react";
import { safeUrl } from "../lib/presentation.mjs";

/** A customer photo with a stable box; a failed or missing image falls back to meaningful content. */
export default function Photo({src,alt,eager=false,fallback,position}:{src?:string;alt:string;eager?:boolean;fallback?:ReactNode;position?:string}) {
  const [failed,setFailed]=useState(""),url=safeUrl(src??"",true);
  if(url&&url!==failed)return <img className="eh-photo" src={url} alt={alt} loading={eager?"eager":"lazy"} fetchPriority={eager?"high":undefined} decoding="async" draggable={false} style={position?{objectPosition:position}:undefined} onError={()=>setFailed(url)}/>;
  return <span className="eh-photo-empty" role="img" aria-label={alt}>{fallback}</span>;
}
