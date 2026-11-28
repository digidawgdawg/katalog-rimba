import type { InvitationConfig } from "./config-types";

/** Older drafts placed film after the couple without listing a video section. */
export function visibleNarrativeSections(sections: InvitationConfig["sections"], videoUrl?: string | null): string[] {
  const ids = [...new Set(sections.order.filter(id => sections.enabled[id] && (id !== "video" || videoUrl?.trim())))];
  if (videoUrl?.trim() && sections.enabled.video !== false && !ids.includes("video")) {
    const couple = ids.indexOf("couple");
    const closing = ids.indexOf("closing");
    ids.splice(couple >= 0 ? couple + 1 : closing >= 0 ? closing : ids.length, 0, "video");
  }
  return ids;
}
