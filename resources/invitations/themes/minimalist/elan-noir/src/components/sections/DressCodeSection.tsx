import { useState } from "react";
import type { InvitationConfig, Locale, Photo } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { safeUrl } from "../../lib/presentation.mjs";

export default function DressCodeSection({config,locale,inspiration=[]}:{config:InvitationConfig;locale:Locale;inspiration?:Photo[]}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  return <div className="enr-section-inner enr-dresscode"><h2>{t.dresscode}</h2>{config.dressCode.theme&&<p><strong>{config.dressCode.theme}</strong></p>}
    <div className="enr-swatches" role="group" aria-label={t.chooseColor}>{config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex)).map(color=><button key={color.hex+color.name} type="button" aria-pressed={selected===color.hex} onClick={()=>setSelected(color.hex)}><span style={{backgroundColor:color.hex}}/><small>{color.name}</small></button>)}</div>
    <p>{config.dressCode.description}</p>{config.dressCode.avoid.length>0&&<p>{locale==="en"?"Please avoid: ":"Mohon hindari: "}{config.dressCode.avoid.join(", ")}</p>}
    {selected&&<p role="status" className="enr-feedback">{t.colorSelected}: {config.dressCode.colors.find(color=>color.hex===selected)?.name}</p>}
    {inspiration.filter(item=>safeUrl(item.src,true)).map((item,index)=><figure className="enr-outfit" key={item.src+index}><figcaption>{item.alt||(locale==="en"?"Outfit inspiration":"Inspirasi busana")}</figcaption><img src={item.src} width={900} height={1200} alt={item.alt} loading="lazy" decoding="async"/></figure>)}
    {inspiration.length>0&&<p className="enr-outfit-note">{locale==="en"?"A little inspiration. Choose pieces that suit you and the palette above.":"Sebagai inspirasi. Sesuaikan pilihan busana dengan diri Anda dan palet di atas."}</p>}
  </div>;
}
