import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Batik, Flourish } from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const colors=config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex)),chosen=colors.find(color=>color.hex===selected);
  return <div className="lp-section-inner lp-dresscode"><h2>{t.dresscode}</h2><Flourish/>
    <div className="lp-attire-card"><header className="lp-attire-heading"><Batik/><p>{locale==="id"?"Busana untuk merayakan bersama":"Attire for our celebration"}</p>{config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}</header>
      {config.dressCode.description&&<p className="lp-attire-description">{config.dressCode.description}</p>}
      {colors.length>0&&<><div className="lp-attire-palette" role="group" aria-label={t.chooseColor} style={{'--lp-attire-columns':Math.min(colors.length,4)} as CSSProperties}>{colors.map(color=><button type="button" key={color.hex+color.name} aria-pressed={selected===color.hex} onClick={()=>setSelected(color.hex)}>
        <span className="lp-attire-fabric" style={{backgroundColor:color.hex}} aria-hidden="true"><span className="lp-attire-check"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m5 10 3 3 7-7"/></svg></span></span><span className="lp-attire-color-name">{color.name}</span>
      </button>)}</div><p className="lp-attire-selection" role="status" aria-live="polite">{chosen?`${t.colorSelected}: ${chosen.name}`:locale==="id"?"Sentuh warna untuk inspirasi busana Anda.":"Tap a color for your outfit inspiration."}</p></>}
      {config.dressCode.avoid.length>0&&<div className="lp-attire-avoid"><strong>{locale==="en"?"Please avoid":"Mohon hindari"}</strong><p>{config.dressCode.avoid.join(", ")}</p></div>}
    </div>
  </div>;
}
