import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { asset, safeUrl } from "../../lib/presentation.mjs";
import { Seal, FramedPhoto } from "../Ornaments";
import RimbaLogo from "../../../../../../_shared/components/RimbaLogo";

export default function ClosingSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}) {
  const t=getCopy(locale),[feedback,setFeedback]=useState("");
  const url=mode!=="private"?safeUrl(config.shareUrl):"",message=config.entitlements.customStyle&&config.shareMessage.trim()?config.shareMessage:`${config.couple.bride.name} & ${config.couple.groom.name}`,whatsapp=url?"https://wa.me/?text="+encodeURIComponent(`${message}\n${url}`):"";
  async function copy(){if(!url)return;try{await navigator.clipboard.writeText(url);setFeedback(t.shareCopied);}catch{setFeedback(t.shareFailed);}}
  async function share(){if(!url)return;if(!navigator.share){await copy();return;}try{await navigator.share({title:config.coverTitle,url});}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setFeedback(t.shareFailed);}}
  return <div className="ln-closing">{config.gallery.length>0&&<div className="ln-closing-portrait"><FramedPhoto src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="ln-section-inner ln-closing-copy"><Seal/><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="ln-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="ln-closing-source">{config.closing.source}</p>}
      <div className="ln-share-actions">{whatsapp&&<a className="ln-button ln-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>}<button className="ln-button ln-button-outline" type="button" disabled={!url} onClick={copy}>{locale==="id"?"Salin tautan":"Copy link"}</button><button className="ln-text-link" type="button" disabled={!url} onClick={share}>{locale==="id"?"Opsi berbagi lainnya":"More sharing options"}</button></div>{!url&&<p className="ln-form-note">{t.sharePreview}</p>}<p role="status" className="ln-feedback">{feedback}</p>
    </div><footer className="elegant-brand-footer" lang={locale} aria-label="Rimba Digital"><span>{locale==="id"?"Dibuat oleh":"Made by"}</span><RimbaLogo src={asset("images/rimba-brand.png")} size={38} className="elegant-brand-logo"/></footer>
  </div>;
}
