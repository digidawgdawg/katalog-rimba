import {useEffect,useRef} from "react";

type Options={enabled:boolean;premium:boolean;full:boolean};
/** Finite reading transitions never require ambient-animation entitlement. */
export function installRoseraieMotion(shell:HTMLElement,{enabled,premium,full}:Options){
  const pane=shell.querySelector<HTMLElement>("[data-scroll-reader]");
  if(!pane||typeof IntersectionObserver==="undefined")return()=>{};
  const sharedEntrance=Boolean(shell.closest('[data-master-contract="roseraie-scroll"]'));
  const media=matchMedia("(prefers-reduced-motion: reduce)"),html=document.documentElement;
  const visited=new WeakSet<Element>(),targets=new Set<HTMLElement>(),scenes=new Set<HTMLElement>(),visible=new Set<HTMLElement>(),playing=new Set<EventTarget>();
  let disposed=false;
  const permitted=()=>enabled&&(full||!media.matches);
  const opened=()=>html.dataset.rimbaOpening!=="closed";
  function ambient(){
    if(disposed)return;
    shell.dataset.rsBotanicals=permitted()&&premium&&opened()&&!document.hidden&&!shell.querySelector("dialog[open]")&&!playing.size&&html.dataset.rimbaAmbient!=="off"?"running":"paused";
  }
  const observer=new IntersectionObserver(entries=>{
    if(disposed)return;
    for(const entry of entries){
      const node=entry.target as HTMLElement;
      if(scenes.has(node)){entry.isIntersecting?visible.add(node):visible.delete(node);node.dataset.rsBotanicVisible=entry.isIntersecting?"true":"false";}
      else if(entry.isIntersecting&&permitted()&&opened()){visited.add(node);node.dataset.rsStage="shown";observer.unobserve(node);}
    }
    ambient();
  },{root:pane,threshold:0,rootMargin:"0px 0px -18px 0px"});
  function register(node:HTMLElement,kind?:string){
    // The bundled master owns entrances; this hook still controls botanical visibility and sway.
    if(sharedEntrance)return;
    if(node.matches('[role="status"],[role="alert"],.rs-feedback,[data-rs-static]'))return;
    if(node.querySelector("[data-photo-row]")){node.querySelectorAll<HTMLElement>("[data-photo-row]").forEach(row=>register(row,row.dataset.photoRow==="0"?"row":"row-reverse"));return;}
    if(node.matches(".rs-people,.rs-people>article,.rs-story-chapters,.rs-story-chapter,.rs-agenda-group,.rs-agenda-group>ol,.rs-inviting,.rs-rsvp-intro,.rs-closing-copy")){
      [...node.children].forEach(child=>register(child as HTMLElement));return;
    }
    if(node.closest("[data-rs-botanical]")&&!node.matches("[data-rs-botanical]"))return;
    const motion=kind??(node.matches("[data-rs-botanical]")?"botanical":node.matches("h1,h2")?"heading":/photo|portrait|video-frame/.test(node.className)||(node.matches("figure")&&node.querySelector("video,iframe"))?"photo":node.matches("svg")?"ornament":node.matches("li")?"item":"copy");
    targets.add(node);node.dataset.rsEnter=motion;
  }
  function refresh(){
    if(disposed)return;
    observer.disconnect();
    shell.querySelectorAll<HTMLElement>(".rs-section-inner,.rs-cover-copy").forEach(section=>[...section.children].forEach(child=>register(child as HTMLElement)));
    shell.querySelectorAll<HTMLElement>("[data-rs-botanical]").forEach(node=>{if(!node.parentElement?.closest("[data-rs-enter]"))register(node,"botanical");});
    shell.querySelectorAll<HTMLElement>("[data-rs-botanical-scene]").forEach(node=>scenes.add(node));
    let step=0;
    targets.forEach(node=>{
      if(!shell.contains(node)){targets.delete(node);return;}
      if(!permitted()){node.removeAttribute("data-rs-stage");return;}
      if(visited.has(node))return;
      node.style.setProperty("--rs-enter-delay",Math.min(step++%4*65,195)+"ms");
      node.dataset.rsStage="pending";
      if(opened())observer.observe(node);
    });
    scenes.forEach(node=>{if(shell.contains(node)){observer.observe(node);node.dataset.rsBotanicVisible=visible.has(node)?"true":"false";}else{scenes.delete(node);visible.delete(node);}});
    ambient();
  }
  const focus=(event:Event)=>{const node=(event.target as Element).closest<HTMLElement>("[data-rs-enter]");if(node&&shell.contains(node)){visited.add(node);observer.unobserve(node);node.removeAttribute("data-rs-stage");}};
  const onPlay=(event:Event)=>{if((event.target as Element)?.tagName==="VIDEO"){playing.add(event.target!);ambient();}};
  const onPause=(event:Event)=>{playing.delete(event.target!);ambient();};
  const mutation=new MutationObserver(records=>{if(records.some(record=>record.type==="childList"||record.attributeName==="data-rimba-opening"))refresh();else ambient();});
  mutation.observe(shell,{childList:true,subtree:true,attributes:true,attributeFilter:["open"]});
  mutation.observe(html,{attributes:true,attributeFilter:["data-rimba-opening","data-rimba-ambient"]});
  media.addEventListener("change",refresh);document.addEventListener("visibilitychange",ambient);document.addEventListener("rimba-ambient-change",ambient);
  shell.addEventListener("focusin",focus);shell.addEventListener("play",onPlay,true);
  for(const name of ["pause","ended","error","emptied"])shell.addEventListener(name,onPause,true);
  refresh();
  return()=>{
    disposed=true;observer.disconnect();mutation.disconnect();media.removeEventListener("change",refresh);document.removeEventListener("visibilitychange",ambient);document.removeEventListener("rimba-ambient-change",ambient);shell.removeEventListener("focusin",focus);shell.removeEventListener("play",onPlay,true);
    for(const name of ["pause","ended","error","emptied"])shell.removeEventListener(name,onPause,true);
    targets.forEach(node=>{node.removeAttribute("data-rs-stage");node.removeAttribute("data-rs-enter");node.style.removeProperty("--rs-enter-delay");});
    scenes.forEach(node=>node.removeAttribute("data-rs-botanic-visible"));delete shell.dataset.rsBotanicals;
  };
}
export function useRoseraieMotion(enabled:boolean,premium:boolean,full:boolean,sections:string){
  const root=useRef<HTMLElement>(null);
  useEffect(()=>{if(root.current)return installRoseraieMotion(root.current,{enabled,premium,full});},[enabled,premium,full,sections]);
  return root;
}
