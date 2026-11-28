import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import Photo from "../Photo";
import { Bloom, Monogram } from "../Ornaments";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

export default function ClosingSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}){
  const t=getCopy(locale),[feedback,setFeedback]=useState("");const url=safeUrl(config.shareUrl);
  async function share(){if(!url||mode==="private")return;try{if(navigator.share)await navigator.share({title:config.coverTitle,url});else{await navigator.clipboard.writeText(url);setFeedback(t.shareCopied);}}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setFeedback(t.shareFailed);}}
  return <><div className="sg-section-inner sg-closing">{config.gallery.length>0&&<div className="sg-closing-portrait"><Photo src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}<div className="sg-closing-emblem"><Monogram couple={config.couple}/><Bloom/></div><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="sg-closing-names">{config.couple.bride.name} & {config.couple.groom.name}</p>{config.closing.source&&<p>{config.closing.source}</p>}<button className="sg-button" type="button" disabled={!url||mode==="private"} onClick={share}>{t.share}</button>{(!url||mode==="private")&&<p className="sg-form-note">{t.sharePreview}</p>}<p role="status" className="sg-feedback">{feedback}</p></div><footer className="elegant-brand-footer" lang={locale} aria-label="Rimba Digital"><RimbaLogo/></footer></>;
}
