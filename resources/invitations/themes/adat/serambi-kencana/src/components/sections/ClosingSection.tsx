import { useState } from "react";
import type { InvitationConfig, Locale, Mode } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";
import { Seal, HeritageArt, FramedPhoto, MelayuCorner, Songket } from "../Ornaments";
import ElegantBrandFooter from "../../../../../../_shared/components/ElegantBrandFooter";

export default function ClosingSection({config,locale,mode}:{config:InvitationConfig;locale:Locale;mode:Mode}) {
  const t=getCopy(locale),[feedback,setFeedback]=useState("");
  const url=mode!=="private"?safeUrl(config.shareUrl):"",message=config.entitlements.customStyle&&config.shareMessage.trim()?config.shareMessage:`${config.couple.bride.name} & ${config.couple.groom.name}`,whatsapp=url?"https://wa.me/?text="+encodeURIComponent(`${message}\n${url}`):"";
  async function copy(){if(!url)return;try{await navigator.clipboard.writeText(url);setFeedback(t.shareCopied);}catch{setFeedback(t.shareFailed);}}
  async function share(){if(!url)return;if(!navigator.share){await copy();return;}try{await navigator.share({title:config.coverTitle,url});}catch(error){if(error instanceof DOMException&&error.name==="AbortError")return;setFeedback(t.shareFailed);}}
  return <div className="sk-closing"><Songket className="sk-closing-songket"/><MelayuCorner className="sk-closing-corner"/>{config.gallery.length>0&&<div className="sk-closing-portrait"><FramedPhoto src={config.gallery[0].src} alt={t.photo}/></div>}
    <div className="sk-section-inner sk-closing-copy"><Seal/><h2>{config.closing.heading}</h2><p>{config.closing.text}</p><p className="sk-closing-names">{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</p>{config.closing.source&&<p className="sk-closing-source">{config.closing.source}</p>}
      {url&&<><div className="sk-share-actions">{whatsapp&&<a className="sk-button sk-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp {"\u2197"}</a>}<button className="sk-button sk-button-outline" type="button" onClick={copy}>{locale==="id"?"Salin tautan":"Copy link"}</button><button className="sk-text-link" type="button" onClick={share}>{locale==="id"?"Opsi berbagi lainnya":"More sharing options"}</button></div><p role="status" className="sk-feedback">{feedback}</p></>}
    <HeritageArt kind="botanical" className="sk-closing-canopy"/></div><ElegantBrandFooter locale={locale}/>
  </div>;
}
