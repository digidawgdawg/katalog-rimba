"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import { useRimbaRenderer } from "../../../../../../_shared/lib/useRimbaRenderer";
import type { InvitationConfig } from "../../lib/config-types";
import { isInvitationConfig } from "../../lib/validate-config";
import MasterInvitation from "../../components/MasterInvitation";

class RenderBoundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return{failed:true};}
  render(){return this.state.failed?<main className="ml-loading" role="alert"><h1>Undangan belum dapat ditampilkan</h1><button type="button" onClick={()=>window.location.reload()}>Muat ulang</button></main>:this.props.children;}
}

export default function RimbaInvitation(){
  const {settings,submitResponse}=useRimbaRenderer<InvitationConfig>("melayu",{maxPayloadBytes:1048576,sessionMaxAgeMs:8*60*60*1000,validateConfig:isInvitationConfig});
  const [guest,setGuest]=useState("");
  useEffect(()=>setGuest((new URLSearchParams(location.search).get("to")??"").slice(0,100)),[]);
  if(!settings)return <main className="ml-loading" aria-live="polite"><span>RIMBA</span><p>Menyiapkan undangan Anda…</p></main>;
  return <RenderBoundary><MasterInvitation {...settings} guest={guest} submitResponse={submitResponse}/></RenderBoundary>;
}
