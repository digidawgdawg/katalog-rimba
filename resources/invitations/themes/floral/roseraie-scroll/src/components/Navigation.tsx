import { useEffect, useRef, useState } from "react";
import type { InvitationConfig, Locale } from "../lib/config-types";
import type { ScrollSection } from "./ScrollExperience";
import { getCopy } from "../lib/i18n";
import { Monogram } from "./Ornaments";
import MusicPlayer from "./MusicPlayer";

export default function Navigation({config,sections,active,progress,locale,setLocale,navigate,demo,onPalette,onFont,effectsEnabled=false,effectsPaused=false,effectsDisabled=false,onEffectsToggle}:{config:InvitationConfig;sections:ScrollSection[];active:string;progress:number;locale:Locale;setLocale:(locale:Locale)=>void;navigate:(id:string)=>void;demo:boolean;onPalette:(palette:string)=>void;onFont:(font:string)=>void;effectsEnabled?:boolean;effectsPaused?:boolean;effectsDisabled?:boolean;onEffectsToggle?:()=>void}){
  const t=getCopy(locale),dialog=useRef<HTMLDialogElement>(null),[opened,setOpened]=useState(false);
  useEffect(()=>{const node=dialog.current;if(opened&&!node?.open)node?.showModal();if(!opened&&node?.open)node.close();},[opened]);
  const eventId=sections.some(section=>section.id==="akad")?"akad":"resepsi";
  const shortcuts=[{id:eventId,label:t.eventsLink},{id:"gallery",label:t.galleryLink},{id:"rsvp",label:"RSVP"}].filter(shortcut=>sections.some(section=>section.id===shortcut.id));
  return <header className="rs-header">
    <div className="rs-toolbar">
      <nav className="rs-quick-nav" aria-label={t.navigation}>{shortcuts.map(shortcut=><a key={shortcut.id} href={`#rs-${shortcut.id}`} aria-current={active===shortcut.id||(shortcut.id===eventId&&(active==="akad"||active==="resepsi"))?"location":undefined} onClick={event=>{event.preventDefault();navigate(shortcut.id);}}>{shortcut.label}</a>)}</nav>
      <div className="rs-header-controls"><MusicPlayer locale={locale} title={config.music.title}/><button type="button" className="rs-menu-button" aria-label={t.menu} aria-expanded={opened} aria-controls="rs-navigation" aria-haspopup="dialog" onClick={()=>setOpened(true)}><span/><span/></button></div>
    </div>
    <progress aria-label={t.progress} max={1} value={progress}/>
    <dialog id="rs-navigation" ref={dialog} className="rs-menu-dialog" aria-label={t.menu} onClose={()=>setOpened(false)} onCancel={()=>setOpened(false)} onClick={event=>{if(event.target===event.currentTarget)setOpened(false);}}>
      <div className="rs-menu-heading"><Monogram couple={config.couple}/><button type="button" aria-label={t.close} onClick={()=>setOpened(false)}>×</button></div>
      {demo&&<p className="rs-demo-label">{t.demo}</p>}
      {effectsEnabled&&<button type="button" className="rs-text-link" aria-pressed={!effectsPaused} aria-label={locale==="id"?"Gerak kelopak":"Petal motion"} disabled={effectsDisabled} onClick={onEffectsToggle}>{locale==="id"?`Kelopak: ${effectsPaused?"jeda":"aktif"}`:`Petals: ${effectsPaused?"paused":"on"}`}</button>}
      <nav aria-label={t.menu}>{sections.map(section=><a key={section.id} href={`#rs-${section.id}`} aria-current={active===section.id?"location":undefined} onClick={event=>{event.preventDefault();dialog.current?.close();setOpened(false);navigate(section.id);}}>{section.title}</a>)}</nav>
      <div className="rs-language" role="group" aria-label={t.language}>{(["id","en"] as const).map(value=><button type="button" lang={value} key={value} aria-pressed={locale===value} onClick={()=>setLocale(value)}>{value==="id"?"Indonesia":"English"}</button>)}</div>
      {demo&&<details className="rs-preview-options"><summary>{t.appearance}</summary><label htmlFor="rs-preview-palette">{t.palette}</label><select id="rs-preview-palette" onChange={event=>onPalette(event.target.value)}><option value="original">{t.defaultStyle}</option><option value="sage">{t.sage}</option><option value="stone">Stone</option></select><label htmlFor="rs-preview-font">{t.font}</label><select id="rs-preview-font" onChange={event=>onFont(event.target.value)}><option value="original">Playfair Display SC</option><option value="Georgia, serif">Georgia</option><option value="'Palatino Linotype', Georgia, serif">Palatino</option></select></details>}
    </dialog>
  </header>;
}
