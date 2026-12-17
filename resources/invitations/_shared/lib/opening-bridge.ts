/** Opening commands use the same parent origin and channel as the existing renderer handshake. */
export function installOpeningBridge(templateId:string):()=>void {
  const channel=new URLSearchParams(location.search).get("channel")??"";
  if(!/^[a-zA-Z0-9]{40}$/.test(channel)||window.parent===window||!document.referrer)return()=>{};
  let origin:string;
  try{origin=new URL(document.referrer).origin;}catch{return()=>{};}
  if(origin!==location.origin)return()=>{};
  const root=document.documentElement;
  root.dataset.rimbaOpening="closed";
  root.dataset.rimbaDecorations="off";
  let mode:string|null=null;
  let bypass=false;
  let decorations=false;
  let hasOpened=false;
  // Excluded masters retain their own ambient handoff implementation.
  const restoreAmbient=templateId!=="warm-narrative"&&templateId!=="jardin-reverie-scroll";
  let ambientRequested=true;
  function receive(event:MessageEvent){
    if(event.source!==window.parent||event.origin!==origin||event.data?.channel!==channel)return;
    const data=event.data;
    if(data.type==="RIMBA_RENDERER_CONFIG"&&data.config?.templateId===templateId&&["catalog","private","public"].includes(data.mode)){
      const wasDecorated=decorations;
      if(restoreAmbient&&wasDecorated)ambientRequested=root.dataset.rimbaAmbient!=="off";
      mode=data.mode;root.dataset.rimbaOpeningMotion=["noir-vow","minimalis-burgundy"].includes(templateId)||data.style?.animation===false?"off":"on";
      bypass=data.hasOpening===false||(mode==="private"&&data.hasOpening!==true);
      if(!hasOpened)root.dataset.rimbaOpening=bypass?"bypass":"closed";
      decorations=data.style?.animation!==false&&(data.style?.decorations===true||(data.style?.decorations===undefined&&mode==="catalog"));
      root.dataset.rimbaDecorations=decorations?"on":"off";
      if(!decorations)root.dataset.rimbaAmbient="off";
      else if(restoreAmbient&&!wasDecorated&&(hasOpened||bypass)){
        root.dataset.rimbaAmbient=ambientRequested?"on":"off";
        document.dispatchEvent(new CustomEvent("rimba-ambient-change"));
      }
    }
    if(data.type!=="RIMBA_RENDERER_OPEN"||mode===null||bypass||hasOpened)return;
    hasOpened=true;
    ambientRequested=data.ambientEnabled!==false;
    root.dataset.rimbaOpening="open";
    root.dataset.rimbaAmbient=decorations&&data.ambientEnabled!==false?"on":"off";
    if(mode==="catalog"&&data.motionFull===true)root.dataset.rimbaMotion="full";
    document.dispatchEvent(new CustomEvent("rimba-ambient-change"));
    if(data.audioStarted!==true)document.dispatchEvent(new CustomEvent("invitation-open"));
  }
  const visibility=()=>{root.dataset.rimbaHidden=document.hidden?"true":"false";};
  visibility();window.addEventListener("message",receive);document.addEventListener("visibilitychange",visibility);
  return()=>{window.removeEventListener("message",receive);document.removeEventListener("visibilitychange",visibility);delete root.dataset.rimbaOpening;delete root.dataset.rimbaDecorations;};
}
