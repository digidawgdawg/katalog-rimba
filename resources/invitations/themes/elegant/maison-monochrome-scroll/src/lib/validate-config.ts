import type { InvitationConfig } from "./config-types";

/** Validate the renderer boundary without merging demo content into a customer's invitation. */
export function isInvitationConfig(value: unknown): value is InvitationConfig {
  if (!value || typeof value !== "object") return false;
  const c = value as Record<string, unknown>;
  if (c.guestInfo !== undefined) {
    const info = c.guestInfo;
    const validText = (text: unknown): text is string => typeof text === "string" && text.length <= 1000;
    if (!info || typeof info !== "object" || Array.isArray(info)) return false;
    const details = info as Record<string, unknown>;
    if (!validText(details.transport) || !validText(details.accommodation) || (details.note !== undefined && !validText(details.note))) return false;
  }
  const string = (v: unknown) => typeof v === "string";
  const object = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
  const fields = (v: unknown, names: string[]) => object(v) && names.every(key => string(v[key]));
  const list = (v: unknown, valid: (item: Record<string, unknown>) => boolean) => Array.isArray(v) && v.every(item => object(item) && valid(item));
  const person = (p: unknown) => fields(p, ["name", "fullName", "parents", "photo", "instagram"]);
  const event = (e: unknown) => fields(e, ["title", "day", "date", "time", "venue", "address", "mapsUrl", "startISO", "endISO"]);
  return c.schemaVersion === 1 && c.templateId === "maison-monochrome-scroll" && c.templateVersion === "1.0.0" && (c.locale === "id" || c.locale === "en")
    && string(c.coverTitle) && string(c.weddingDate) && object(c.couple) && person(c.couple.bride) && person(c.couple.groom) && string(c.couple.hashtag) && string(c.couple.quote)
    && fields(c.greeting, ["heading", "text"]) && fields(c.closing, ["heading", "text", "source"])
    && object(c.events) && event(c.events.akad) && event(c.events.resepsi) && object(c.music) && string(c.music.src) && string(c.music.file)
    && list(c.gallery, p => fields(p, ["src", "alt"])) && list(c.loveStory, p => fields(p, ["chapter", "year", "description", "image"]))
    && list(c.bankAccounts, p => fields(p, ["bank", "name", "number"])) && object(c.rundown) && list(c.rundown.akad, p => fields(p, ["time", "title"])) && list(c.rundown.resepsi, p => fields(p, ["time", "title"]))
    && list(c.turutMengundang, p => string(p.name) && string(p.note)) && object(c.dressCode) && string(c.dressCode.theme) && string(c.dressCode.description)
    && list(c.dressCode.colors, p => string(p.hex) && string(p.name)) && Array.isArray(c.dressCode.avoid) && c.dressCode.avoid.every(string)
    && object(c.sections) && object(c.sections.enabled) && Object.values(c.sections.enabled).every(v => typeof v === "boolean") && Array.isArray(c.sections.order) && c.sections.order.every(string)
    && typeof c.timeZone === "string" && typeof c.shareUrl === "string"
    && object(c.entitlements) && ["story", "video", "customMusic", "customStyle", "shipping"].every(key => typeof (c.entitlements as Record<string, unknown>)[key] === "boolean")
    && (c.entitlements.photos === null || (typeof c.entitlements.photos === "number" && Number.isInteger(c.entitlements.photos) && c.entitlements.photos > 0))
    && (c.giftShipping === null || fields(c.giftShipping, ["recipient", "address", "notes"]))
    && (c.rsvp === null || (object(c.rsvp) && string(c.rsvp.slug)));
}
