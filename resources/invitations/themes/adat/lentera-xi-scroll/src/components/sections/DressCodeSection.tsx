import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { asset } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Seal } from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const dress=config.dressCode,colors=dress.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex)),avoid=dress.avoid.filter(item=>item.trim());
  if(!dress.theme.trim()&&!dress.description.trim()&&!colors.length&&!avoid.length)return null;
  const choice=colors.find(color=>color.hex===selected);
  return <div className="lx-section-inner lx-dresscode lx-attire">
    <Seal/><h2>{t.dresscode}</h2>
    <div className="lx-attire-paper">
      <img className="lx-attire-peony" src={asset("images/refresh/xi-peony-spray-v2.webp")} width="760" height="507" alt="" aria-hidden="true" loading="lazy" decoding="async"/>
      {dress.theme&&<h3>{dress.theme}</h3>}
      {dress.description&&<p className="lx-attire-description">{dress.description}</p>}
      {colors.length>0&&<div className="lx-silk-palette" role="group" aria-label={t.chooseColor}>
        {colors.map((color,index)=><button key={`${color.hex}-${index}`} type="button" aria-pressed={selected===color.hex} onClick={()=>setSelected(color.hex)}>
          <span className="lx-silk-swatch" style={{"--silk-color":color.hex} as CSSProperties} aria-hidden="true"><i/></span>
          <span className="lx-silk-name">{color.name||t.chooseColor}</span><small>{color.hex.toUpperCase()}</small>
        </button>)}
      </div>}
      {colors.length>0&&<p className="lx-attire-feedback" role="status">{choice?`${t.colorSelected}: ${choice.name||choice.hex}`:locale==="id"?"Sentuh warna untuk memilih inspirasi busana Anda.":"Select a color for your outfit inspiration."}</p>}
      {avoid.length>0&&<div className="lx-attire-avoid"><h4>{locale==="id"?"Mohon hindari":"Please avoid"}</h4><ul>{avoid.map((item,index)=><li key={index}>{item}</li>)}</ul></div>}
      <p className="lx-attire-note">{locale==="id"?"Kenakan busana yang membuat Anda nyaman. Kehadiran Anda melengkapi kebahagiaan kami.":"Wear what makes you feel comfortable. Your presence completes our celebration."}</p>
    </div>
  </div>;
}
