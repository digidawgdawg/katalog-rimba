/** Theme-local cinematic entrances. Interactive controls and their dialog ancestors stay stationary. */
export function setJardinAmbient(doc,enabled){
  doc.documentElement.dataset.rimbaAmbient=enabled?'on':'off';
  doc.dispatchEvent(new doc.defaultView.CustomEvent('rimba-ambient-change'));
}

/** Only an explicit editor off-to-on change may replace the inherited opening preference. */
export function restoreJardinEditorAmbient(doc,previousEnabled,enabled,mode){
  if(previousEnabled===false&&enabled===true&&mode==='private'&&doc.documentElement.dataset.rimbaOpening==='bypass'){
    setJardinAmbient(doc,true);
  }
}

export function createJardinMotionHistory(){return {content:new WeakSet(),gardens:new WeakSet()};}

export function observeJardinMotion(shell,{enabled=true,decorations=true,history=createJardinMotionHistory()}={}){
  const doc=shell.ownerDocument,view=doc.defaultView,pane=shell.querySelector('[data-scroll-reader]');
  if(!pane||!view){const empty=()=>{};empty.update=()=>{};return empty;}
  const media=view.matchMedia?.('(prefers-reduced-motion: reduce)');
  const elements=[...pane.querySelectorAll('[data-jr-reveal]')].filter(node=>!node.matches('button,a,input,textarea,select,fieldset,form,dialog,footer')&&!node.closest('[role="status"],[role="alert"],dialog')&&!node.parentElement?.closest('[data-jr-reveal]'));
  const seen=history.content,gardens=[...pane.querySelectorAll('[data-jr-garden]')],seenGardens=history.gardens;
  const scenes=new Map(),sceneByGarden=new Map(),depths=[];
  gardens.forEach(node=>{
    const scene=node.closest('.jr-person,.jr-story article,.jr-scene')||node;
    if(!scenes.has(scene))scenes.set(scene,{layers:[],gardens:[]});
    const layers=[...(node.querySelectorAll?.('[data-jr-layer]')||[])];
    scenes.get(scene).layers.push(...layers);
    scenes.get(scene).gardens.push(node);sceneByGarden.set(node,scene);
    const entries=node.querySelectorAll?.('[data-jr-garden-depth]')||[node.querySelector('[data-jr-garden-depth]')];
    [...entries].filter(Boolean).forEach(depth=>depths.push({node,depth,factor:Number(depth.dataset?.jrGardenDepth)||1}));
  });
  scenes.forEach(({layers})=>layers.sort((a,b)=>Number(a.dataset.jrLayer)-Number(b.dataset.jrLayer)).forEach((layer,index)=>layer.style.setProperty('--jr-layer-order',String(index))));
  let observer,mutation,firstFrame=null,secondFrame=null,depthFrame=null,scrollFrame=null,disposed=false,playing=false,ready=false;
  const opened=()=>doc.documentElement?.dataset.rimbaOpening!=='closed';
  const active=()=>ready&&!disposed&&enabled&&!media?.matches&&!doc.hidden&&!playing&&!shell.querySelector('dialog[open]')&&opened();
  const gardenActive=()=>active()&&decorations&&doc.documentElement?.dataset.rimbaAmbient!=='off'&&shell.dataset.gardenPaused!=='true';
  const visible=node=>{
    const root=pane.getBoundingClientRect(),rect=node.getBoundingClientRect();
    return root.height>0&&rect.width>0&&rect.height>0&&rect.bottom>root.top&&rect.top<root.bottom-48&&rect.right>root.left&&rect.left<root.right;
  };
  const visibleScene=scene=>scene.getBoundingClientRect?visible(scene):scenes.get(scene).gardens.some(visible);
  const resetDepth=()=>{
    if(depthFrame!==null)view.cancelAnimationFrame(depthFrame);
    depthFrame=null;
    depths.forEach(({depth})=>depth.style.removeProperty('transform'));
  };
  const updateDepth=()=>{
    depthFrame=null;
    if(!gardenActive()){resetDepth();return;}
    const viewport=pane.getBoundingClientRect(),center=(viewport.top+viewport.bottom)/2;
    const changes=depths.map(({node,depth,factor})=>{
      const rect=node.getBoundingClientRect();
      const inView=viewport.height>0&&rect.width>0&&rect.height>0&&rect.bottom>viewport.top&&rect.top<viewport.bottom&&rect.right>viewport.left&&rect.left<viewport.right;
      const offset=inView?Math.max(-10,Math.min(10,((rect.top+rect.bottom)/2-center)/viewport.height*20))*factor:null;
      return {depth,offset};
    });
    changes.forEach(({depth,offset})=>{if(offset===null)depth.style.removeProperty('transform');else depth.style.setProperty('transform',`translate3d(0,${offset.toFixed(2)}px,0)`);});
  };
  const scheduleDepth=()=>{
    if(!gardenActive()){resetDepth();return;}
    if(depthFrame===null)depthFrame=view.requestAnimationFrame(updateDepth);
  };
  const cancel=()=>{
    if(firstFrame!==null)view.cancelAnimationFrame(firstFrame);
    if(secondFrame!==null)view.cancelAnimationFrame(secondFrame);
    firstFrame=null;secondFrame=null;
  };
  const reveal=()=>{
    if(!active()||firstFrame!==null||secondFrame!==null)return;
    firstFrame=view.requestAnimationFrame(()=>{
      firstFrame=null;if(!active())return;
      secondFrame=view.requestAnimationFrame(()=>{
        secondFrame=null;if(!active())return;
        const entering=elements.filter(node=>!seen.has(node)&&visible(node));
        entering.forEach(node=>{seen.add(node);node.dataset.jrState='shown';observer?.unobserve(node);});
        if(gardenActive())scenes.forEach(({gardens:sceneGardens},scene)=>{
          if(!visibleScene(scene))return;
          sceneGardens.filter(node=>!seenGardens.has(node)).forEach(node=>{seenGardens.add(node);node.dataset.gardenState='entered';node.dataset.gardenRunning='true';});
        });
      });
    });
  };
  const sync=()=>{
    if(disposed)return;
    shell.dataset.motionState=active()?'running':'paused';
    shell.dataset.gardenMotionState=gardenActive()?'running':'paused';
    const visibleScenes=new Set([...scenes.keys()].filter(visibleScene));
    gardens.forEach(node=>{node.dataset.gardenRunning=gardenActive()&&visibleScenes.has(sceneByGarden.get(node))?'true':'false';});
    scheduleDepth();
    if(active())reveal();else cancel();
  };
  const setup=()=>{
    if(disposed)return;
    cancel();resetDepth();
    ready=Boolean(enabled&&!media?.matches&&view.IntersectionObserver&&view.MutationObserver&&view.requestAnimationFrame);
    shell.dataset.motionDisabled=ready?'false':'true';
    if(!ready){elements.forEach(node=>{if(!seen.has(node))node.removeAttribute('data-jr-state');});gardens.forEach(node=>{if(!seenGardens.has(node))node.dataset.gardenState='instant';});sync();return;}
    if(!observer)observer=new view.IntersectionObserver(sync,{root:pane,threshold:0,rootMargin:'0px 0px -48px 0px'});
    elements.forEach(node=>{
      if(seen.has(node)){if(!node.dataset.jrState)node.dataset.jrState='instant';}
      else{node.dataset.jrState='pending';observer.observe(node);}
    });
    gardens.forEach(node=>{
      if(seenGardens.has(node)){if(!node.dataset.gardenState)node.dataset.gardenState='instant';}
      else node.dataset.gardenState=decorations?'pending':'instant';
      observer.observe(node);
    });
    scenes.forEach((_,scene)=>{if(scene.getBoundingClientRect)observer.observe(scene);});
    sync();
  };
  const focus=event=>{
    if(!ready||!opened()||disposed||event.target===pane)return;
    elements.forEach(node=>{
      if(node===event.target||node.contains(event.target)||event.target.contains?.(node)){seen.add(node);node.dataset.jrState='instant';observer?.unobserve(node);}
    });
  };
  const start=()=>{playing=true;sync();},stop=()=>{playing=false;sync();};
  const scroll=()=>{
    if(disposed||!view.requestAnimationFrame||scrollFrame!==null)return;
    scrollFrame=view.requestAnimationFrame(()=>{scrollFrame=null;sync();});
  };
  if(view.MutationObserver){
    mutation=new view.MutationObserver(sync);
    mutation.observe(doc.documentElement,{attributes:true,attributeFilter:['data-rimba-opening','data-rimba-ambient']});
    mutation.observe(shell,{subtree:true,attributes:true,attributeFilter:['open','data-garden-paused']});
  }
  doc.addEventListener('invitation-open',sync);
  doc.addEventListener('rimba-ambient-change',sync);
  doc.addEventListener('visibilitychange',sync);
  doc.addEventListener('invitation-video-play',start);
  doc.addEventListener('invitation-video-stop',stop);
  shell.addEventListener('focusin',focus);
  pane.addEventListener('scroll',scroll,{passive:true});
  media?.addEventListener('change',setup);
  setup();
  const cleanup=()=>{
    disposed=true;cancel();resetDepth();if(scrollFrame!==null)view.cancelAnimationFrame(scrollFrame);scrollFrame=null;observer?.disconnect();mutation?.disconnect();
    doc.removeEventListener('invitation-open',sync);
    doc.removeEventListener('rimba-ambient-change',sync);
    doc.removeEventListener('visibilitychange',sync);
    doc.removeEventListener('invitation-video-play',start);
    doc.removeEventListener('invitation-video-stop',stop);
    shell.removeEventListener('focusin',focus);
    pane.removeEventListener('scroll',scroll);
    media?.removeEventListener('change',setup);
    elements.forEach(node=>node.removeAttribute('data-jr-state'));
    gardens.forEach(node=>{delete node.dataset.gardenState;delete node.dataset.gardenRunning;});
    delete shell.dataset.motionState;
    delete shell.dataset.gardenMotionState;
    delete shell.dataset.motionDisabled;
  };
  cleanup.update=options=>{enabled=options.enabled;decorations=options.decorations;setup();};
  return cleanup;
}
