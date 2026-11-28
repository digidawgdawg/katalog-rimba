import { useState } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Bloom, Flourish } from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  return <div className="sk-section-inner sk-dresscode"><h2>{t.dresscode}</h2><Flourish/>{config.dressCode.theme&&<p><strong>{config.dressCode.theme}</strong></p>}<div className="sk-swatches" role="group" aria-label={t.chooseColor}>{config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex)).map(color=><button key={color.hex+color.name} type="button" aria-pressed={selected===color.hex} onClick={()=>setSelected(color.hex)}><span style={{backgroundColor:color.hex}}/><small>{color.name}</small></button>)}</div><p>{config.dressCode.description}</p>{config.dressCode.avoid.length>0&&<p>{locale==="en"?"Please avoid: ":"Mohon hindari: "}{config.dressCode.avoid.join(", ")}</p>}{selected&&<p role="status" className="sk-feedback">{t.colorSelected}: {config.dressCode.colors.find(color=>color.hex===selected)?.name}</p>}<Bloom/></div>;
}
