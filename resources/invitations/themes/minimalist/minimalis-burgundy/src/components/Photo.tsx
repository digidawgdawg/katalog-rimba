import { useState } from "react";
import { safeUrl } from "../lib/presentation.mjs";

export default function Photo({ src, alt, eager = false, fallback = "◇" }: { src: string; alt: string; eager?: boolean; fallback?: string }) {
  const [failed, setFailed] = useState("");
  const url = safeUrl(src, true);
  return url && failed !== url ? <img src={url} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(url)}/> : <span className="mb-photo-fallback" role="img" aria-label={alt}>{fallback}</span>;
}
