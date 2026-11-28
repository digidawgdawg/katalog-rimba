import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Heading } from "../Stationery";

export default function DressCodeSection({ config, locale }: { config: InvitationConfig; locale: Locale }) {
  const [selected,setSelected]=useState(""),t=getCopy(locale);
  const colors=config.dressCode.colors.filter(color=>color.name.trim()||color.hex.trim());
  const avoid=config.dressCode.avoid.filter(item=>item.trim()),theme=config.dressCode.theme.trim();
  const selectedColor=selected?colors.find(color=>color.hex.trim()===selected):undefined;
  return <div className="mb-slide-content mb-dresscode">
    <div className="mb-dresscode-intro">
      {theme&&<p className="mb-dresscode-label" data-mb-reveal="type">{t.dresscode}</p>}
      <Heading>{theme||t.dresscode}</Heading>
      {config.dressCode.description.trim()&&<p className="mb-dresscode-description" data-mb-reveal="type">{config.dressCode.description}</p>}
    </div>
    {colors.length>0&&<div className="mb-dresscode-palette">
      <p className="mb-dresscode-label" data-mb-reveal="type">{t.chooseColor}</p>
      <div className="mb-swatches" role="group" aria-label={t.chooseColor}>{colors.map((color,index)=>{
        const hex=color.hex.trim(),valid=/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(hex);
        return <button type="button" key={index} disabled={!valid} aria-pressed={valid&&selected===hex} onClick={()=>setSelected(hex)} data-mb-reveal="swatch" data-mb-step={index%4}>
          <span className="mb-swatch-fabric" aria-hidden="true" style={valid?{"--mb-swatch":hex} as CSSProperties:undefined}/>
          <span className="mb-swatch-name">{color.name.trim()||`${locale==="en"?"Color":"Warna"} ${index+1}`}</span>
          {!valid&&<span className="mb-swatch-unavailable">{locale==="en"?"Color unavailable":"Warna belum tersedia"}</span>}
        </button>;
      })}</div>
    </div>}
    {selectedColor&&<p className="mb-feedback" role="status">{t.colorSelected}: {selectedColor.name.trim()||`${locale==="en"?"Color":"Warna"} ${colors.indexOf(selectedColor)+1}`}</p>}
    {avoid.length>0&&<div className="mb-dresscode-avoid" data-mb-reveal="type"><p className="mb-dresscode-label">{locale==="en"?"Please avoid":"Mohon hindari"}</p><ul>{avoid.map((item,index)=><li key={index}>{item}</li>)}</ul></div>}
  </div>;
}
