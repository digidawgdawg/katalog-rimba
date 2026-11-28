import { Suspense } from "react";
import MasterInvitation from "@/components/MasterInvitation";
import type { InvitationConfig } from "@/lib/config-types";
import sample from "../../invitation.config.json";
export default function Page() {
  const config = {...sample,bankAccounts:[],rsvp:null,sections:{...sample.sections,enabled:{...sample.sections.enabled,gift:false}}} as InvitationConfig;
  return <Suspense><MasterInvitation config={config} /></Suspense>;
}
