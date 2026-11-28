import { useState } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Garland, Flourish } from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),en=locale==='en',[selected,setSelected]=useState('');
  const colors=config.dressCode.colors.map((color,index)=>({...color,key:`${index}:${color.hex.toLowerCase()}:${color.name}`,hex:/^#([a-f\d]{3}|[a-f\d]{6})$/i.test(color.hex)?color.hex:null}));
  const chosen=colors.find(color=>color.key===selected&&color.hex);
  return <div className="jl-section-inner jl-dresscode"><h2>{t.dresscode}</h2><Flourish/>
    <div className="jl-attire-card"><header className="jl-attire-heading"><Garland/><p>{en?'An invitation to bloom':'Mekar bersama hari bahagia'}</p>{config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}</header>
      {config.dressCode.description&&<p className="jl-attire-description">{config.dressCode.description}</p>}
      {colors.length>0&&<><div className="jl-attire-colors" role="group" aria-label={t.chooseColor}>{colors.map(color=><button key={color.key} type="button" disabled={!color.hex} aria-pressed={chosen?.key===color.key} onClick={()=>setSelected(color.key)}>
        <span className={`jl-attire-fabric${color.hex?'':' jl-attire-unavailable'}`} style={color.hex?{backgroundColor:color.hex}:undefined} aria-hidden="true"><span className="jl-attire-check"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m5 10 3 3 7-7"/></svg></span></span><span className="jl-attire-color-name">{color.name}</span>{!color.hex&&<small>{en?'Color unavailable':'Warna belum tersedia'}</small>}
      </button>)}</div><p className="jl-attire-selection" role="status" aria-live="polite">{chosen?`${t.colorSelected}: ${chosen.name}`:en?'Choose a shade for your garden party look.':'Sentuh warna untuk inspirasi busana Anda.'}</p></>}
      {config.dressCode.avoid.length>0&&<div className="jl-attire-avoid"><strong>{en?'Please avoid':'Mohon hindari'}</strong><p>{config.dressCode.avoid.join(', ')}</p></div>}
    </div>
  </div>;
}
