import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";
import { Bloom, Monogram } from "../Ornaments";

export default function ClosingSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}){
  const t=getCopy(locale),[feedback,setFeedback]=useState("");const url=safeUrl(config.shareUrl);
  async function share(){if(!url||mode==="private")return;try{if(navigator.share)await navigator.share({title:config.coverTitle,url});else{await navigator.clipboard.writeText(url);setFeedback(t.shareCopied);}}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setFeedback(t.shareFailed);}}
  return <div className="iv-section-inner iv-closing"><div className="iv-closing-emblem" data-ib-reveal="ornament"><Monogram couple={config.couple}/><Bloom/></div><h2 data-ib-reveal="type">{config.closing.heading}</h2><p data-ib-reveal="type">{config.closing.text}</p><p className="iv-closing-names" data-ib-reveal="closing">{config.couple.bride.name} & {config.couple.groom.name}</p>{config.closing.source&&<p data-ib-reveal="type">{config.closing.source}</p>}<button className="iv-button" type="button" disabled={!url||mode==="private"} onClick={share}>{t.share}</button>{(!url||mode==="private")&&<p className="iv-form-note">{t.sharePreview}</p>}<p role="status" className="iv-feedback">{feedback}</p><footer className="iv-brand-footer" aria-label="Rimba Digital"><RimbaLogo /></footer></div>;
}
