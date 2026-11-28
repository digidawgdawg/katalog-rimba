import MasterInvitation from "@/components/MasterInvitation";
import { demoConfig } from "@/lib/resolve-config";
export default function Page() {
  const config = {...demoConfig, bankAccounts: [], rsvp: undefined,
    sections: {...demoConfig.sections, enabled: {...demoConfig.sections.enabled, gift: false}}};
  return <MasterInvitation config={config} />;
}
