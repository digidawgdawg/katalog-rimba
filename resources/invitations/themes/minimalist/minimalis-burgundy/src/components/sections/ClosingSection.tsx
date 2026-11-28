import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import { Heading } from "../Stationery";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

export default function ClosingSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}) {
  const t=getCopy(locale),[feedback,setFeedback]=useState(""),url=safeUrl(config.shareUrl);
  async function share(){if(!url)return;try{if(navigator.share){await navigator.share({title:config.coverTitle,url});}else{await navigator.clipboard.writeText(url);setFeedback(t.shareCopied);}}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setFeedback(t.shareFailed);}}
  return <div className="mb-slide-content mb-closing mb-cinema"><Heading>{config.closing.heading}</Heading><p data-mb-reveal="type">{config.closing.text}</p><p className="mb-signature" data-mb-reveal="closing"><span>{config.couple.bride.name}</span><span>&amp; {config.couple.groom.name}</span></p>{config.closing.source&&<p data-mb-reveal="type">{config.closing.source}</p>}<button type="button" className="mb-button" disabled={!url||mode==="private"} onClick={share}>{t.share} ↗</button>{(!url||mode==="private")&&<p className="mb-form-note">{t.sharePreview}</p>}<p role="status" className="mb-feedback">{feedback}</p><footer className="mb-brand-footer" aria-label="Rimba Digital"><RimbaLogo /></footer></div>;
}
