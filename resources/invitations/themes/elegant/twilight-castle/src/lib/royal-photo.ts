import { safeUrl } from "../../../../../_shared/lib/invitation-presentation.mjs";
import { invitationPhoto } from "./invitation-media";

/** Customer URLs stay unchanged; only legacy relative photo filenames belong to the CDN. */
export function safeRoyalPhoto(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim() || /[\u0000-\u001f\\]/.test(value)) { return undefined; }
  const trimmed = value.trim();
  if (trimmed.startsWith("//")) { return undefined; }
  if (trimmed.startsWith("/") || /^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return safeUrl(value, true) ? value : undefined;
  }
  if (!/^[a-z0-9_][a-z0-9_./ -]*\.(?:avif|gif|jpe?g|png|webp)$/i.test(trimmed)
    || trimmed.split("/").some(part => part === "." || part === "..")) { return undefined; }
  const resolved = invitationPhoto(trimmed);
  return safeUrl(resolved, true) || undefined;
}
