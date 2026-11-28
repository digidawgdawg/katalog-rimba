"use client";

import { InvitationFailure } from "@/components/shared/InvitationFailure";

export default function InvitationError({ reset }: { reset: () => void }) {
  return <InvitationFailure reset={reset} />;
}
