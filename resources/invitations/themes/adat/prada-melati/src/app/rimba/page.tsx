"use client";

import MasterInvitation from "@/components/MasterInvitation";
import type { InvitationConfig } from "@/lib/config-types";
import { useRimbaRenderer } from "../../../../../../_shared/lib/useRimbaRenderer";

export default function RimbaInvitation() {
  const {settings, submitResponse} = useRimbaRenderer<InvitationConfig>("prada-melati");
  if (!settings) return <main className="master-empty" data-rimba-renderer="prada-melati"><p>Menyiapkan undangan…</p><small>Buka preview melalui katalog Rimba.</small></main>;
  return <MasterInvitation {...settings} submitResponse={submitResponse} />;
}
