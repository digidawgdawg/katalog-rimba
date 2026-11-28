import { useEffect, useState, type CSSProperties } from "react";
import { safeUrl, calendarUrl, countdown, agendaItems } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import type { InvitationConfig } from "../../lib/config-types";
import { asset, Ornament, Section } from "../Decor";

function Countdown({date,en}:{date:string;en:boolean}){
  const [parts,setParts]=useState(()=>countdown(date));
  useEffect(()=>{const tick=()=>setParts(countdown(date));tick();const timer=setInterval(tick,1000);return()=>clearInterval(timer);},[date]);
  if(!parts)return null;
  return <dl className="ml-countdown" data-ml-reveal="copy" aria-label={en?"Wedding countdown":"Hitung mundur pernikahan"}>{parts.map((value:number,index:number)=><div key={index}><dt>{(en?["Days","Hours","Minutes","Seconds"]:["Hari","Jam","Menit","Detik"])[index]}</dt><dd>{String(value).padStart(2,"0")}</dd></div>)}</dl>;
}

export function EventSection({config,kind}:{config:InvitationConfig;kind:"akad"|"resepsi"}){
  const event=config.events[kind],en=config.locale==="en",maps=safeUrl(event.mapsUrl),calendar=calendarUrl(event,config.couple);
  return <Section title={event.title} className="ml-event-section" scene="canopy">
    <div className="ml-event-sheet" data-event-kind={kind}>
      <div className="ml-event-panorama" data-ml-reveal="photo" aria-hidden="true"><img src={asset("melayu-pelamin-panorama-v6")} alt="" loading="lazy" decoding="async"/></div>
      <div className="ml-event-details">
        <p className="ml-event-date" data-ml-reveal="copy">{event.day}<strong>{event.date}</strong><span>{event.time}</span></p>
        <div className="ml-venue">
          {event.venue&&<h3 data-ml-reveal="heading">{event.venue}</h3>}
          {event.address&&<p data-ml-reveal="copy">{event.address}</p>}
        </div>
        <div className="ml-links">{maps&&<a className="ml-button" href={maps} target="_blank" rel="noopener noreferrer">{en?"View location":"Lihat lokasi"} <span aria-hidden="true">↗</span></a>}{calendar&&<a className="ml-text-link" href={calendar} target="_blank" rel="noopener noreferrer">{en?"Save the date":"Simpan tanggal"} <span aria-hidden="true">↗</span></a>}</div>
      </div>
    </div>
    {kind==="akad"&&<Countdown date={event.startISO||config.weddingDate} en={en}/>}
  </Section>;
}

export function DressCodeSection({dressCode,locale}:{dressCode:InvitationConfig["dressCode"];locale:InvitationConfig["locale"]}){
  const en=locale==="en",colors=dressCode.colors.filter(color=>color.name.trim()||/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(color.hex));
  const avoid=dressCode.avoid.filter(value=>value.trim());
  return <Section title={en?"Dress code":"Busana Tamu"} className="ml-dresscode-section" scene="flowerbed">
    <div className="ml-dress-intro">
      {dressCode.theme&&<h3 data-ml-reveal="heading">{dressCode.theme}</h3>}
      {dressCode.description&&<p data-ml-reveal="copy">{dressCode.description}</p>}
    </div>
    {colors.length>0&&<ul className="ml-swatches" aria-label={en?"Suggested colours":"Panduan warna busana"}>{colors.map((color,index)=>{
      const valid=/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(color.hex);
      return <li key={index} data-ml-reveal="swatch">
        <span className="ml-fabric" data-color-available={valid} style={valid?{"--ml-swatch":color.hex} as CSSProperties:undefined} aria-hidden="true"/>
        <span className="ml-swatch-name">{color.name||(en?`Colour ${index+1}`:`Warna ${index+1}`)}</span>
        {!valid&&<small>{en?"Colour reference unavailable":"Referensi warna belum tersedia"}</small>}
      </li>;
    })}</ul>}
    {avoid.length>0&&<div className="ml-dress-avoid"><h4>{en?"Please avoid":"Mohon hindari"}</h4><p>{avoid.join(", ")}</p></div>}
  </Section>;
}

export function RundownSection({rundown,locale}:{rundown:InvitationConfig["rundown"];locale:InvitationConfig["locale"]}){
  return <Section title={locale==="en"?"The celebration":"Susunan Acara"} className="ml-rundown-section" scene="canopy">
    <ol className="ml-agenda">{agendaItems(rundown).map((item:{time:string;title:string},index:number)=><li key={index}>
      <time data-ml-reveal="copy">{item.time}</time><span data-ml-reveal="heading">{item.title}</span>
    </li>)}</ol>
  </Section>;
}

export function FamiliesSection({families,locale}:{families:InvitationConfig["turutMengundang"];locale:InvitationConfig["locale"]}){
  return <Section title={locale==="en"?"Together with our families":"Turut Mengundang"} className="ml-families-section" scene="flowerbed">
    <ul className="ml-families">{families.map((family,index)=><li key={index}>
      {family.name&&<h3 data-ml-reveal="heading">{family.name}</h3>}{family.note&&<p data-ml-reveal="copy">{family.note}</p>}
    </li>)}</ul>
    <span className="ml-families-flourish" data-ml-reveal="ornament" aria-hidden="true"><Ornament name="melayu-gallery-garland-v5"/></span>
  </Section>;
}
