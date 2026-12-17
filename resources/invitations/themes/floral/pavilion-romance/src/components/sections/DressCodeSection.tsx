"use client";
import {useState} from "react";
import type {InvitationConfig} from "@/lib/config-types";
import PaintedBotanical from "../shared/PaintedBotanical";

export default function DressCodeSection({dressCode}:{dressCode:InvitationConfig["dressCode"]}) {
 const colors=dressCode.colors.filter(c=>/^#[a-f0-9]{6}$/i.test(c.hex)&&c.name.trim()),[selected,setSelected]=useState("");
 const choice=colors.find(c=>c.hex===selected),avoid=dressCode.avoid.filter(x=>x.trim());
 return <section id="dresscode" className="snap-section flow-section reveal-scope pavilion-dress-section">
  <div className="pavilion-dress-botanical pavilion-dress-botanical-left" aria-hidden="true"><PaintedBotanical file="TallSwayBloom1.webp"/></div>
  <div className="pavilion-dress-botanical pavilion-dress-botanical-right" aria-hidden="true"><PaintedBotanical file="TallSwayBloom2.webp" sway={2}/></div>
  <div className="pavilion-dress-card" data-pavilion-content>
   <header><p className="pavilion-dress-kicker">Pavilion Romance</p><h2>Dress Code</h2>{dressCode.theme&&<h3>{dressCode.theme}</h3>}</header>
   {dressCode.description&&<p className="pavilion-dress-description">{dressCode.description}</p>}
   {colors.length>0&&<><div className="pavilion-dress-palette" role="group" aria-label="Pilihan warna busana">{colors.map((color,i)=><button key={color.hex+color.name} type="button" aria-pressed={selected===color.hex} onClick={()=>setSelected(color.hex)} style={{"--fabric-color":color.hex,"--fabric-tilt":(i%2===0?-3:3)+"deg"} as React.CSSProperties}><span className="pavilion-fabric" aria-hidden="true"/><span>{color.name}</span></button>)}</div><p className="pavilion-dress-selection" role="status" aria-live="polite">{choice?`Pilihan Anda: ${choice.name}`:"Sentuh warna untuk memilih nuansa busana."}</p></>}
   {avoid.length>0&&<aside className="pavilion-dress-avoid"><h4>Mohon hindari</h4><p>{avoid.join(" · ")}</p></aside>}
  </div>
 </section>;
}
