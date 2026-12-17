import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Icon, SectionHeading } from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const colors=config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex)),chosen=colors.find(color=>color.hex===selected);
  return <div className="ar-section-inner ar-dresscode"><SectionHeading title={t.dresscode}/>
    <div className="ar-attire-card" data-ar-reveal="zoom-in"><header className="ar-attire-heading"><span className="ar-attire-icons"><Icon kind="suit"/><Icon kind="dress"/></span><p>{locale==="id"?"Busana untuk merayakan bersama":"Attire for our celebration"}</p>{config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}</header>
      {config.dressCode.description&&<p className="ar-attire-description">{config.dressCode.description}</p>}
      {colors.length>0&&<><div className="ar-attire-palette" role="group" aria-label={t.chooseColor} style={{'--ar-attire-columns':Math.min(colors.length,4)} as CSSProperties}>{colors.map(color=><button type="button" key={color.hex+color.name} aria-pressed={selected===color.hex} onClick={()=>setSelected(color.hex)}>
        <span className="ar-attire-fabric" style={{backgroundColor:color.hex}} aria-hidden="true"><span className="ar-attire-check"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m5 10 3 3 7-7"/></svg></span></span><span className="ar-attire-color-name">{color.name}</span>
      </button>)}</div><p className="ar-attire-selection" role="status" aria-live="polite">{chosen?`${t.colorSelected}: ${chosen.name}`:locale==="id"?"Sentuh warna untuk inspirasi busana Anda.":"Tap a color for your outfit inspiration."}</p></>}
      {config.dressCode.avoid.length>0&&<div className="ar-attire-avoid"><strong>{locale==="en"?"Please avoid":"Mohon hindari"}</strong><p>{config.dressCode.avoid.join(", ")}</p></div>}
    </div>
  </div>;
}
