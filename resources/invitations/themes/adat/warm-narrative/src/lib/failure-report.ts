export type FailureKind = "media" | "response" | "render";
const sections = new Set(["cover", "greeting", "couple", "video", "lovestory", "akad", "resepsi", "dresscode", "gallery", "rsvp", "gift", "rundown", "turut", "closing"]);

/** Reports deliberately omit guest form values, raw errors, URLs and access tokens. */
export function buildFailureReport(section: string, kind: FailureKind, time = new Date().toISOString()): string {
  const code = kind === "media" ? "WARM_MEDIA" : kind === "response" ? "WARM_RSVP" : "WARM_RENDER";
  return `Laporan gangguan undangan\nTemplate: Warm Narrative\nBagian: ${sections.has(section) ? section : "undangan"}\nKode: ${code}\nWaktu: ${time}`;
}

export function whatsappReportUrl(number: string | undefined, report: string): string | null {
  if (typeof number !== "string") return null;
  const digits = number.replace(/[ ()-]/g, "").replace(/^\+/, "");
  return /^[1-9]\d{7,14}$/.test(digits) ? `https://wa.me/${digits}?text=${encodeURIComponent(report)}` : null;
}
