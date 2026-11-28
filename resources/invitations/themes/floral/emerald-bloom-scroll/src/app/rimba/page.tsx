"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import { useRimbaRenderer } from "../../../../../../_shared/lib/useRimbaRenderer";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { isInvitationConfig } from "../../lib/validate-config";
import MasterInvitation from "../../components/MasterInvitation";

class RenderBoundary extends Component<{locale:Locale;children:ReactNode},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return{failed:true};}
  render(){const t=getCopy(this.props.locale);return this.state.failed?<main className="eb-loading" role="alert"><h1>{t.error}</h1><button type="button" onClick={()=>window.location.reload()}>{t.reload}</button></main>:this.props.children;}
}

export default function RimbaInvitation(){
  const {settings,submitResponse}=useRimbaRenderer<InvitationConfig>("emerald-bloom-scroll",{maxPayloadBytes:1048576,sessionMaxAgeMs:8*60*60*1000,validateConfig:isInvitationConfig});
  const [guest,setGuest]=useState(""),[waiting,setWaiting]=useState(false);
  useEffect(()=>{setGuest((new URLSearchParams(location.search).get("to")??"").slice(0,100));const timer=setTimeout(()=>setWaiting(true),12000);return()=>clearTimeout(timer);},[]);
  const t=getCopy(settings?.config.locale??"id");
  if(!settings)return <main className="eb-loading" aria-live="polite"><span>RIMBA</span><p>{waiting?t.connection:t.waiting}</p>{waiting&&<button type="button" onClick={()=>window.location.reload()}>{t.reload}</button>}</main>;
  return <RenderBoundary locale={settings.config.locale}><MasterInvitation {...settings} guest={guest} submitResponse={submitResponse}/></RenderBoundary>;
}
