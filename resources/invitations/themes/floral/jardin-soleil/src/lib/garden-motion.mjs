/** Decorative ink is drawn once; ambient flowers never run without the reader's consent. */
export function observeGardenMotion(pane,{enabled=true,decorations=true}={}){
  const doc=pane.ownerDocument,view=doc.defaultView,shell=pane.closest('.jl-master');
  const media=view.matchMedia('(prefers-reduced-motion: reduce)');
  const master=pane.closest('[data-master-contract]')?.hasAttribute?.('data-master-contract')===true;
  const ink=master?[]:[...pane.querySelectorAll('[data-jardin-line]')],accents=[...pane.querySelectorAll('[data-jardin-ambient]')];
  const visible=new Set(),seen=new WeakSet();
  let keyboard=false;
  const update=()=>{
    const gateClosed=doc.documentElement.dataset.rimbaOpening==='closed';
    const draw=enabled&&!media.matches&&!keyboard&&!!view.IntersectionObserver;
    for(const line of ink){
      if(!draw){line.dataset.drawing='complete';seen.add(line);}
      else if(!seen.has(line)){
        if(!gateClosed&&visible.has(line)){line.dataset.drawing='drawn';seen.add(line);}
        else line.dataset.drawing='waiting';
      }
    }
    const playing=[...pane.querySelectorAll('video')].some(video=>!video.paused&&!video.ended);
    const run=enabled&&decorations&&!media.matches&&!doc.hidden&&!gateClosed&&doc.documentElement.dataset.rimbaAmbient!=='off'&&shell?.dataset.gardenPaused!=='true'&&!pane.querySelector('dialog[open]')&&!playing;
    for(const accent of accents)accent.dataset.running=String(run&&visible.has(accent));
  };
  const observer=view.IntersectionObserver?new view.IntersectionObserver(entries=>{
    for(const entry of entries){if(entry.isIntersecting)visible.add(entry.target);else visible.delete(entry.target);}
    update();
  },{root:pane,threshold:0}):null;
  [...ink,...accents].forEach(node=>observer?.observe(node));
  const mutations=view.MutationObserver?new view.MutationObserver(update):null;
  if(shell)mutations?.observe(shell,{attributes:true,subtree:true,attributeFilter:['open','data-garden-paused']});
  const key=event=>{if(['Tab','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)){keyboard=true;ink.forEach(line=>{line.dataset.drawing='complete';seen.add(line);});}};
  const events=['invitation-open','rimba-ambient-change','visibilitychange'];
  const videoEvents=['play','pause','ended','error','emptied'];
  events.forEach(event=>doc.addEventListener(event,update));
  videoEvents.forEach(event=>pane.addEventListener(event,update,true));
  doc.addEventListener('keydown',key);media.addEventListener('change',update);update();
  return()=>{
    observer?.disconnect();mutations?.disconnect();media.removeEventListener('change',update);doc.removeEventListener('keydown',key);
    events.forEach(event=>doc.removeEventListener(event,update));videoEvents.forEach(event=>pane.removeEventListener(event,update,true));
    ink.forEach(line=>delete line.dataset.drawing);accents.forEach(accent=>delete accent.dataset.running);
  };
}
