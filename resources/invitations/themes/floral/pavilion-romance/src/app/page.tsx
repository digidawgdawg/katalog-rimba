import { headers } from "next/headers";
import InvitationExperience from "@/components/shared/InvitationExperience";
import { resolveConfig } from "@/lib/resolve-config";

export default async function Page() {
  const h = await headers();
  const host = (h.get("host") ?? "").split(":")[0];
  const config = await resolveConfig(host === "pavilion-romance.rimba.io" ? null : h.get("x-rimba-slug"));
  return <InvitationExperience config={config} />;
}
