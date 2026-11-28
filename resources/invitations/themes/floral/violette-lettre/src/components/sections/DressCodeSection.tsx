import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Garland, Flourish } from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const colors=config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex));
  const chosen=colors.find(color=>color.hex===selected);
  return <div className="vl-section-inner vl-dresscode"><h2>{t.dresscode}</h2><Flourish/>
    <div className="vl-attire-letter">
      <div className="vl-attire-heading"><p>{locale==="id"?"Panduan busana tamu":"Guest attire guide"}</p>{config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}</div>
      {config.dressCode.description&&<p className="vl-attire-description">{config.dressCode.description}</p>}
      {colors.length>0&&<>
        <div className="vl-attire-palette" role="group" aria-label={t.chooseColor} style={{"--vl-attire-columns":Math.min(colors.length,4)} as CSSProperties}>
          {colors.map(color=><button key={color.hex+color.name} type="button" aria-pressed={selected===color.hex} onClick={()=>setSelected(color.hex)}>
            <span className="vl-fabric-sample" style={{backgroundColor:color.hex}} aria-hidden="true"><span className="vl-fabric-check"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m5 10 3 3 7-7"/></svg></span></span>
            <span className="vl-fabric-name">{color.name}</span>
          </button>)}
        </div>
        <p className="vl-attire-selection" role="status" aria-live="polite">{chosen?`${t.colorSelected}: ${chosen.name}`:locale==="id"?"Sentuh warna untuk inspirasi busana Anda.":"Tap a color for your outfit inspiration."}</p>
      </>}
      {config.dressCode.avoid.length>0&&<div className="vl-attire-avoid"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-11v2"/></svg><div><strong>{locale==="en"?"Please avoid":"Mohon hindari"}</strong><p>{config.dressCode.avoid.join(", ")}</p></div></div>}
      <div className="vl-attire-botanical" aria-hidden="true"><Garland/></div>
    </div>
  </div>;
}
