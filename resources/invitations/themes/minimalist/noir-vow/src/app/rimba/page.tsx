"use client";

import MasterInvitation from "@/components/MasterInvitation";
import type { InvitationConfig } from "@/lib/config-types";
import { useRimbaRenderer } from "../../../../../../_shared/lib/useRimbaRenderer";

export default function RimbaInvitation() {
  const { settings, submitResponse } = useRimbaRenderer<InvitationConfig>("noir-vow");
  if (!settings) return <main data-rimba-renderer="noir-vow" style={{ minHeight: "100svh", display: "grid", placeContent: "center", color: "var(--text)" }}><p>Menyiapkan undangan…</p><small>Buka preview melalui katalog Rimba.</small></main>;
  return <MasterInvitation {...settings} submitResponse={submitResponse} />;
}
