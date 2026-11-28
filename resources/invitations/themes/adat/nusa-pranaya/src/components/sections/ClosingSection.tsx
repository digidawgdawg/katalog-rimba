import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import { Seal, HeritageArt, FramedPhoto } from "../Ornaments";
import ElegantBrandFooter from "../../../../../../_shared/components/ElegantBrandFooter";

export default function ClosingSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}) {
  const t=getCopy(locale),[feedback,setFeedback]=useState("");
  const url=mode!=="private"?safeUrl(config.shareUrl):"",message=config.entitlements.customStyle&&config.shareMessage.trim()?config.shareMessage:`${config.couple.bride.name} & ${config.couple.groom.name}`,whatsapp=url?"https://wa.me/?text="+encodeURIComponent(`${message}\n${url}`):"";
  async function copy(){if(!url)return;try{await navigator.clipboard.writeText(url);setFeedback(t.shareCopied);}catch{setFeedback(t.shareFailed);}}
  async function share(){if(!url)return;if(!navigator.share){await copy();return;}try{await navigator.share({title:config.coverTitle,url});}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setFeedback(t.shareFailed);}}
  return <div className="np-closing">{config.gallery.length>0&&<div className="np-closing-portrait"><FramedPhoto src={config.gallery[config.gallery.length-1].src} alt={t.photo}/></div>}
    <div className="np-section-inner np-closing-copy"><Seal/><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="np-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="np-closing-source">{config.closing.source}</p>}
      <div className="np-share-actions">{whatsapp&&<a className="np-button np-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>}<button className="np-button np-button-outline" type="button" disabled={!url} onClick={copy}>{locale==="id"?"Salin tautan":"Copy link"}</button><button className="np-text-link" type="button" disabled={!url} onClick={share}>{locale==="id"?"Opsi berbagi lainnya":"More sharing options"}</button></div>{!url&&<p className="np-form-note">{t.sharePreview}</p>}<p role="status" className="np-feedback">{feedback}</p>
    <HeritageArt kind="floral" className="np-closing-canopy"/></div><ElegantBrandFooter locale={locale}/>
  </div>;
}
