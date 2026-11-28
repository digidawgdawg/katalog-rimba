import { useEffect } from "react";

/** A real tap/key gesture may enable audio; scrolling itself never forces autoplay. */
export default function InteractionAudio(){
  useEffect(()=>{
    let started=false;
    const start=()=>{if(started)return;started=true;document.dispatchEvent(new CustomEvent("invitation-open"));};
    const key=(event:KeyboardEvent)=>{if(event.key==="Enter"||event.key===" ")start();};
    document.addEventListener("pointerup",start);document.addEventListener("keydown",key);
    return()=>{document.removeEventListener("pointerup",start);document.removeEventListener("keydown",key);};
  },[]);
  return null;
}
