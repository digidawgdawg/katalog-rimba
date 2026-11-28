import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import { Seal, HeritageArt, FramedPhoto } from "../Ornaments";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

export default function ClosingSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}) {
  const t=getCopy(locale),[feedback,setFeedback]=useState("");
  const url=mode!=="private"?safeUrl(config.shareUrl):"",message=config.entitlements.customStyle&&config.shareMessage.trim()?config.shareMessage:`${config.couple.bride.name} & ${config.couple.groom.name}`,whatsapp=url?"https://wa.me/?text="+encodeURIComponent(`${message}\n${url}`):"";
  async function copy(){if(!url)return;try{await navigator.clipboard.writeText(url);setFeedback(t.shareCopied);}catch{setFeedback(t.shareFailed);}}
  async function share(){if(!url)return;if(!navigator.share){await copy();return;}try{await navigator.share({title:config.coverTitle,url});}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setFeedback(t.shareFailed);}}
  return <div className="lp-closing">{config.gallery.length>0&&<div className="lp-closing-portrait"><FramedPhoto src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="lp-section-inner lp-closing-copy"><Seal/><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="lp-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="lp-closing-source">{config.closing.source}</p>}
      <div className="lp-share-actions">{whatsapp&&<a className="lp-button lp-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>}<button className="lp-button lp-button-outline" type="button" disabled={!url} onClick={copy}>{locale==="id"?"Salin tautan":"Copy link"}</button><button className="lp-text-link" type="button" disabled={!url} onClick={share}>{locale==="id"?"Opsi berbagi lainnya":"More sharing options"}</button></div>{!url&&<p className="lp-form-note">{t.sharePreview}</p>}<p role="status" className="lp-feedback">{feedback}</p>
    <HeritageArt kind="floral" className="lp-closing-canopy"/></div><footer className="elegant-brand-footer lp-brand-footer" lang={locale} aria-label="Rimba Digital"><RimbaLogo size={38} className="elegant-brand-logo"/></footer>
  </div>;
}
