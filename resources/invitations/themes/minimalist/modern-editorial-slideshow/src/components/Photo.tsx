import { useState } from "react";
import { safeUrl } from "../lib/presentation.mjs";

/** A missing customer upload keeps its frame and accessible alternative, without demo substitution. */
export default function Photo({ src, alt, className = "", eager = false, fallback = "" }: { src: string; alt: string; className?: string; eager?: boolean; fallback?: string }) {
  const [failed, setFailed] = useState("");
  const url = safeUrl(src, true);
  return url && failed !== url ? <img className={className} src={url} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(url)}/> : <span className={`photo-fallback ${className}`} role="img" aria-label={alt}>{fallback || "◇"}</span>;
}
