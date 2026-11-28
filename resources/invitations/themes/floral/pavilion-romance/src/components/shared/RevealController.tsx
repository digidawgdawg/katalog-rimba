"use client";
import {useEffect,useRef} from "react";
import {useInvitationReducedMotion} from "../../../../../../_shared/lib/useInvitationReducedMotion";

export default function RevealController({sectionKey=""}:{sectionKey?:string}) {
 const reduced=useInvitationReducedMotion(),seen=useRef(new WeakSet<Element>());
 useEffect(()=>{
  const shell=document.querySelector<HTMLElement>(".pavilion-motion-root"),pane=shell?.querySelector<HTMLElement>(".content-scroll");if(!shell||!pane)return;
  const scopes=Array.from(shell.querySelectorAll<HTMLElement>(".reveal-scope"));
  const targets:HTMLElement[]=[];
  for(const scope of scopes){
   const content=scope.querySelector<HTMLElement>(":scope > .relative.z-10");
   const candidates=(content?Array.from(content.children):Array.from(scope.children)).flatMap(child=>child.matches(".pavilion-story-chapters")?Array.from(child.children):[child]);
   let order=0;
   for(const node of candidates){const target=node as HTMLElement;if(target.getAttribute("aria-hidden")==="true"||target.matches(".soft-wash,[data-enter],style,script")||!target.textContent?.trim()&&!target.querySelector("img,video,form"))continue;
    target.dataset.pavilionReveal=target.matches("h1,h2,header")||target.querySelector("h1,h2")||target.classList.contains("pavilion-section-heading")?"heading":/photo|figure|gallery/.test(target.className)||target.matches("[data-invitation-gallery]")||target.querySelector("img,video")?"photo":"copy";
    target.style.setProperty("--pavilion-delay",Math.min(order++,3)*110+"ms");targets.push(target);
   }
  }
  let observer:IntersectionObserver|null=null,visibility:IntersectionObserver|null=null;
  const clear=()=>{observer?.disconnect();targets.forEach(t=>delete t.dataset.pavilionState);};
  function setup(){
   clear();visibility?.disconnect();
   const open=document.documentElement.dataset.rimbaOpening!=="closed";
   const off=reduced||document.documentElement.dataset.rimbaOpeningMotion==="off"||document.documentElement.dataset.rimbaAnimation==="off";
   shell!.dataset.pavilionMotion=!off&&open?"on":"off";
   if(off||!open||typeof IntersectionObserver==="undefined")return;
   const scrollRoot=/auto|scroll/.test(getComputedStyle(pane!).overflowY)?pane:null;
   visibility=new IntersectionObserver(entries=>entries.forEach(e=>(e.target as HTMLElement).dataset.pavilionVisible=e.isIntersecting?"true":"false"),{root:scrollRoot,threshold:0});scopes.forEach(s=>visibility!.observe(s));
   observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){const t=e.target as HTMLElement;if(!seen.current.has(t)){t.dataset.pavilionState="shown";seen.current.add(t);}observer?.unobserve(t);}},{root:scrollRoot,threshold:0,rootMargin:"0px 0px -16px 0px"});
   const bottom=scrollRoot?.getBoundingClientRect().bottom??innerHeight;
   for(const t of targets){if(seen.current.has(t))continue;if(t.getBoundingClientRect().top<bottom-16){seen.current.add(t);continue;}t.dataset.pavilionState="pending";observer.observe(t);}
  }
  const keyboard=(e:KeyboardEvent)=>{if(["Tab","ArrowDown","ArrowUp","PageDown","PageUp","Home","End"," "].includes(e.key))clear();};
  const focus=(e:FocusEvent)=>{for(const t of targets)if(t.contains(e.target as Node)){delete t.dataset.pavilionState;seen.current.add(t);observer?.unobserve(t);}};
  const gate=typeof MutationObserver==="undefined"?null:new MutationObserver(setup);
  gate?.observe(document.documentElement,{attributes:true,attributeFilter:["data-rimba-opening","data-rimba-opening-motion","data-rimba-animation"]});
  setup();document.addEventListener("invitation-open",setup);document.addEventListener("rimba-ambient-change",setup);document.addEventListener("keydown",keyboard);shell.addEventListener("focusin",focus);
  return()=>{clear();gate?.disconnect();visibility?.disconnect();document.removeEventListener("invitation-open",setup);document.removeEventListener("rimba-ambient-change",setup);document.removeEventListener("keydown",keyboard);shell.removeEventListener("focusin",focus);targets.forEach(t=>{delete t.dataset.pavilionReveal;t.style.removeProperty("--pavilion-delay");});scopes.forEach(s=>delete s.dataset.pavilionVisible);delete shell.dataset.pavilionMotion;};
 },[reduced,sectionKey]);
 return null;
}
