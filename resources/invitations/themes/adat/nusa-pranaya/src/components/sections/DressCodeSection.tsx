import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Bloom, Flourish } from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),en=locale==='en',[selected,setSelected]=useState('');
  const colors=config.dressCode.colors.map((color,index)=>({...color,key:`${index}:${color.hex.toLowerCase()}:${color.name}`,hex:/^#([a-f\d]{3}|[a-f\d]{6})$/i.test(color.hex)?color.hex:null}));
  const chosen=colors.find(color=>color.key===selected&&color.hex),avoid=config.dressCode.avoid.filter(note=>note.trim());
  return <div className="np-section-inner np-dresscode"><h2>{t.dresscode}</h2><Flourish/>
    <div className="np-attire-card" data-np-motion-skip><header className="np-attire-heading" data-np-reveal="copy"><Bloom/><p>{en?'Woven into our celebration':'Terjalin dalam hari bahagia'}</p>{config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}</header>
      {config.dressCode.description&&<p className="np-attire-description" data-np-reveal="copy">{config.dressCode.description}</p>}
      {colors.length>0&&<><div className="np-attire-colors" role="group" aria-label={t.chooseColor} style={{'--np-attire-columns':Math.min(colors.length,3)} as CSSProperties}>{colors.map(color=><button key={color.key} type="button" disabled={!color.hex} aria-pressed={chosen?.key===color.key} onClick={()=>setSelected(color.key)}>
        <span className={`np-attire-cloth${color.hex?'':' np-attire-unavailable'}`} style={color.hex?{backgroundColor:color.hex}:undefined} aria-hidden="true"><span className="np-attire-check"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m5 10 3 3 7-7"/></svg></span></span><span className="np-attire-color-name">{color.name}</span>{!color.hex&&<small>{en?'Color unavailable':'Warna belum tersedia'}</small>}
      </button>)}</div><p className="np-attire-selection" role="status" aria-live="polite">{chosen?`${t.colorSelected}: ${chosen.name}`:en?'Choose a color for your outfit inspiration.':'Sentuh warna untuk inspirasi busana Anda.'}</p></>}
      {avoid.length>0&&<div className="np-attire-avoid" data-np-reveal="copy"><strong>{en?'Please avoid':'Mohon hindari'}</strong><p>{avoid.join(', ')}</p></div>}
    </div>
  </div>;
}
