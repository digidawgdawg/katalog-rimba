"use client";

import { PradaPanel } from "@/components/shared/PradaComposition";
import { asset, hideOnError } from "@/lib/assets";
import defaults from "../../../invitation.config.json";
import type { InvitationConfig } from "@/lib/config-types";

export default function GreetingSection({ greeting = defaults.greeting, couple }: {
  greeting?: InvitationConfig["greeting"]; couple: InvitationConfig["couple"];
}) {
  const names = `${couple.groom.name} & ${couple.bride.name}`;
  return <PradaPanel id="greeting">
    <div className="pm-invocation" data-prada-reveal="heading">
      <img src={asset("MelatiSprig")} alt="" aria-hidden="true" className="pm-invocation-sprig" onError={hideOnError} />
      <p className="pm-eyebrow">Dengan cinta dan doa</p>
      {greeting.heading && <h2 dir="auto" lang={/[\u0600-\u06ff]/.test(greeting.heading) ? "ar" : "id"}>{greeting.heading}</h2>}
    </div>
    <div className="pm-welcome" data-prada-reveal="welcome">
      <div className="pm-monogram" aria-hidden="true"><span>{couple.groom.name[0]}</span><i>&amp;</i><span>{couple.bride.name[0]}</span></div>
      <p className="pm-welcome-message">{greeting.text}</p>
      <p className="pm-welcome-names">{names}</p>
      <span className="pm-welcome-flourish" aria-hidden="true" />
    </div>
  </PradaPanel>;
}
