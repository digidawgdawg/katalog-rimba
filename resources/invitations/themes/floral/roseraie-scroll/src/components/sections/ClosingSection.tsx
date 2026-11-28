import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";
import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import Photo from "../Photo";
import {Monogram} from "../Ornaments";
import {AtelierBloom as Bloom} from "../RoseraieArt";

export default function ClosingSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}){
  const t=getCopy(locale),[feedback,setFeedback]=useState("");const url=mode!=="private"?safeUrl(config.shareUrl):"";
  const message=config.entitlements.customStyle&&config.shareMessage.trim()?config.shareMessage:config.couple.bride.name+" & "+config.couple.groom.name;
  const whatsapp=url?"https://wa.me/?text="+encodeURIComponent(message+"\n"+url):"";
  async function share(){if(!url||mode==="private")return;try{if(navigator.share)await navigator.share({title:config.coverTitle,url});else{await navigator.clipboard.writeText(url);setFeedback(t.shareCopied);}}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setFeedback(t.shareFailed);}}
  return <div className="rs-section-inner rs-closing">
    {config.gallery.length>0&&<div className="rs-closing-portrait"><Photo src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="rs-closing-copy"><div className="rs-closing-emblem"><Monogram couple={config.couple}/><Bloom/></div>{config.closing.heading&&<h2>{config.closing.heading}</h2>}{config.closing.text&&<p>{config.closing.text}</p>}<p className="rs-closing-names">{config.couple.bride.name} & {config.couple.groom.name}</p>{config.closing.source&&<p>{config.closing.source}</p>}
      <div className="rs-share-actions">{whatsapp&&<a className="rs-button rs-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>}<button className="rs-text-link" type="button" disabled={!url||mode==="private"} onClick={share}>{t.share}</button></div>
      {(!url||mode==="private")&&<p className="rs-form-note">{t.sharePreview}</p>}<p role="status" className="rs-feedback">{feedback}</p>
    </div>
    <footer className="rs-footer" aria-label="Rimba Digital"><RimbaLogo/></footer>
  </div>;
}
