/** Twilight's two-plane fly-through, adapted to Jardin's existing botanical artwork. */
export function gardenJourneyFrame(value){
  const progress=Math.max(0,Math.min(1,Number.isFinite(value)?value:0));
  return {
    world:1+progress*.2,
    front:1+progress*2.6,
    frontOpacity:1-Math.max(0,(progress-.62)/.38),
    copy:1-Math.min(1,progress/.4),
    bridge:Math.max(0,(progress-.45)/.55),
  };
}

export function observeGardenJourney(shell,{enabled=true,decorations=true}={}){
  const doc=shell.ownerDocument,view=doc.defaultView,pane=shell.querySelector('[data-scroll-reader]'),journey=shell.querySelector('[data-jr-gate]');
  if(!view||!pane||!journey)return()=>{};
  const stage=journey.querySelector('[data-jr-gate-stage]'),world=journey.querySelector('[data-jr-gate-world]');
  const fronts=[...journey.querySelectorAll('[data-jr-gate-front]')],copy=journey.querySelector('[data-jr-gate-copy]'),bridge=journey.querySelector('[data-jr-gate-bridge]');
  if(!stage||!world||!copy||!bridge)return()=>{};
  const media=view.matchMedia?.('(prefers-reduced-motion: reduce)');
  let frame=null,disposed=false,playing=false;
  const allowed=()=>enabled&&decorations&&!media?.matches&&doc.documentElement.dataset.rimbaAmbient!=='off'&&shell.dataset.gardenPaused!=='true'&&Boolean(view.requestAnimationFrame);
  const active=()=>allowed()&&!disposed&&!doc.hidden&&!playing&&doc.documentElement.dataset.rimbaOpening!=='closed'&&!shell.querySelector('dialog[open]');
  const write=(node,key,value)=>{if(node.style.getPropertyValue?.(key)!==value)node.style.setProperty(key,value);};
  const cancel=()=>{if(frame!==null)view.cancelAnimationFrame(frame);frame=null;};
  const reset=()=>{
    cancel();delete journey.dataset.gateMotion;
    for(const key of ['--jr-gate-height','--jr-gate-travel','--jr-gate-pin-top'])journey.style.removeProperty(key);
    for(const node of [world,...fronts,copy,bridge]){node.style.removeProperty('transform');node.style.removeProperty('opacity');}
  };
  const paint=()=>{
    frame=null;if(!active())return;
    // Read the whole cover before pinning: a customer photo or long names may exceed the viewport.
    const viewport=pane.getBoundingClientRect(),height=stage.getBoundingClientRect().height,top=journey.getBoundingClientRect().top;
    if(!viewport.height||!height)return;
    const lead=Math.max(0,height-viewport.height),travel=viewport.height*1.2;
    const values=gardenJourneyFrame((viewport.top-top-lead)/travel);
    write(journey,'--jr-gate-height',height+'px');write(journey,'--jr-gate-travel',travel+'px');write(journey,'--jr-gate-pin-top',-lead+'px');
    write(world,'transform',`scale(${values.world})`);
    for(const front of fronts){write(front,'transform',`scale(${values.front})`);write(front,'opacity',String(values.frontOpacity));}
    write(copy,'opacity',String(values.copy));write(bridge,'opacity',String(values.bridge));
  };
  const schedule=()=>{if(active()&&frame===null)frame=view.requestAnimationFrame(paint);};
  const sync=()=>{if(disposed)return;if(!allowed()){reset();return;}journey.dataset.gateMotion='on';if(active())schedule();else cancel();};
  const play=()=>{playing=true;sync();},stop=()=>{playing=false;sync();};
  const resize=view.ResizeObserver?new view.ResizeObserver(schedule):null;
  resize?.observe(stage);resize?.observe(pane);
  const mutation=view.MutationObserver?new view.MutationObserver(sync):null;
  mutation?.observe(doc.documentElement,{attributes:true,attributeFilter:['data-rimba-opening','data-rimba-ambient']});
  mutation?.observe(shell,{subtree:true,attributes:true,attributeFilter:['open','data-garden-paused']});
  pane.addEventListener('scroll',schedule,{passive:true});view.addEventListener('resize',schedule);
  doc.addEventListener('invitation-open',sync);doc.addEventListener('rimba-ambient-change',sync);doc.addEventListener('visibilitychange',sync);
  doc.addEventListener('invitation-video-play',play);doc.addEventListener('invitation-video-stop',stop);media?.addEventListener('change',sync);
  sync();
  return()=>{
    disposed=true;reset();resize?.disconnect();mutation?.disconnect();
    pane.removeEventListener('scroll',schedule);view.removeEventListener('resize',schedule);
    doc.removeEventListener('invitation-open',sync);doc.removeEventListener('rimba-ambient-change',sync);doc.removeEventListener('visibilitychange',sync);
    doc.removeEventListener('invitation-video-play',play);doc.removeEventListener('invitation-video-stop',stop);media?.removeEventListener('change',sync);
  };
}
