import {useEffect,useRef} from "react";

export type TimelineDrawOptions={prefix:"bv"|"vs"|"vv"|"pa"|"sp"|"ps"|"cr"|"tr";reader:string;shell:string;dot:string;branch:string};
const completedTimelines = new WeakSet<HTMLElement>();

export function useTimelineDraw(enabled:boolean,revision:unknown,options:TimelineDrawOptions){
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>root.current?mountTimelineDraw(root.current,enabled,options):undefined,[enabled,revision,options]);
  return root;
}

/** The ink advances at a constant speed; each dot waits for the ink to reach its centre. */
export function mountTimelineDraw(timeline:HTMLElement,enabled:boolean,options:TimelineDrawOptions,host:Window & typeof globalThis=window){
  const pane=timeline.closest<HTMLElement>(options.reader);
  const stateKey=`${options.prefix}Rundown`,stateAttribute=`data-${options.prefix}-rundown`;
  if(!pane)return;
  const dots=[...timeline.querySelectorAll<HTMLElement>(options.dot)];
  if(!dots.length)return;
  const branches=[...timeline.querySelectorAll<HTMLElement>(options.branch)];
  const doc=host.document,media=host.matchMedia("(prefers-reduced-motion: reduce)");
  const master=timeline.closest<HTMLElement>('[data-master-contract]')?.hasAttribute?.('data-master-contract')===true;
  const traceSelector=':scope > svg path[data-motion-draw-trace]';
  let trace:SVGPathElement|null=master?timeline.querySelector<SVGPathElement>(traceSelector):null;
  let observer:IntersectionObserver|null=null,visible=false,disposed=false;
  const measure=()=>{
    if(disposed)return;
    const top=timeline.getBoundingClientRect().top;
    const centers=dots.map(dot=>{const box=dot.getBoundingClientRect();return box.top+box.height/2-top;});
    const start=Math.max(0,centers[0]-22),height=Math.max(1,centers.at(-1)!+12-start);
    const duration=master?Math.max(0,Number(trace?.dataset.masterDuration)||0):Math.min(5600,Math.max(2200,1800+dots.length*300));
    const entryDelay=master?Math.max(0,Number(trace?.dataset.masterDelay)||0):0;
    timeline.style.setProperty(`--${options.prefix}-rail-top`,`${start}px`);
    timeline.style.setProperty(`--${options.prefix}-rail-height`,`${height}px`);
    timeline.style.setProperty(`--${options.prefix}-draw-duration`,`${duration}ms`);
    dots.forEach((dot,index)=>{
      const delay=Math.round(entryDelay+(centers[index]-start)/height*duration);
      dot.style.setProperty(`--${options.prefix}-dot-delay`,`${delay}ms`);
      branches[index]?.style.setProperty(`--${options.prefix}-branch-delay`,`${delay+110}ms`);
    });
  };
  const clearStyles=()=>{
    timeline.removeAttribute(stateAttribute);
    [`--${options.prefix}-rail-top`,`--${options.prefix}-rail-height`,`--${options.prefix}-draw-duration`,`--${options.prefix}-draw-play-state`].forEach(key=>timeline.style.removeProperty(key));
    dots.forEach(dot=>dot.style.removeProperty(`--${options.prefix}-dot-delay`));branches.forEach(branch=>branch.style.removeProperty(`--${options.prefix}-branch-delay`));
  };
  if(master){
    let timing='';
    const sync=()=>{
      if(disposed)return;
      const nextTiming=`${trace?.dataset.masterDuration??''}:${trace?.dataset.masterDelay??''}`;
      if(timing!==nextTiming){timing=nextTiming;measure();}
      const entrance=trace?.dataset.masterEntrance;
      const next=entrance==='complete'?undefined:entrance==='shown'?'drawing':'pending';
      if(next===undefined){if(timeline.dataset[stateKey]!==undefined)timeline.removeAttribute(stateAttribute);}
      else if(timeline.dataset[stateKey]!==next)timeline.dataset[stateKey]=next;
      timeline.style.setProperty(`--${options.prefix}-draw-play-state`,trace?.dataset.masterPlayback==='running'?'running':'paused');
    };
    const refresh=()=>{trace=timeline.querySelector<SVGPathElement>(traceSelector);sync();};
    const lineChanged=(event:Event)=>{
      if((event as CustomEvent<{element?:Element}>).detail?.element===trace)sync();
    };
    const resize=typeof host.ResizeObserver!=="undefined"?new host.ResizeObserver(measure):null;
    resize?.observe(timeline);
    doc.addEventListener('rimba-motion-assets-change',refresh);
    doc.addEventListener('rimba-line-motion-change',lineChanged);
    sync();
    return()=>{
      disposed=true;resize?.disconnect();
      doc.removeEventListener('rimba-motion-assets-change',refresh);
      doc.removeEventListener('rimba-line-motion-change',lineChanged);
      clearStyles();
    };
  }
  const begin=()=>{
    if(disposed||!enabled||media.matches||!visible||timeline.dataset[stateKey]!=="pending")return;
    const state=doc.documentElement.dataset.rimbaOpening,privateView=timeline.closest<HTMLElement>(options.shell)?.dataset.mode==="private";
    if(state!==undefined&&state!=="open"&&state!=="bypass"&&!privateView)return;
    timeline.dataset[stateKey]="drawing";
    completedTimelines.add(timeline);
  };
  const setup=()=>{
    if(disposed)return;
    observer?.disconnect();timeline.removeAttribute(stateAttribute);measure();
    if(!enabled||media.matches||typeof host.IntersectionObserver==="undefined"){completedTimelines.add(timeline);return;}
    if(completedTimelines.has(timeline))return;
    const box=timeline.getBoundingClientRect(),viewport=pane.getBoundingClientRect();
    visible=box.bottom>viewport.top&&box.top<viewport.bottom-24;
    timeline.dataset[stateKey]="pending";
    observer=new host.IntersectionObserver(entries=>{if(disposed)return;visible=entries.some(entry=>entry.isIntersecting);begin();},{root:pane,threshold:0,rootMargin:"0px 0px -24px 0px"});
    observer.observe(timeline);begin();
  };
  const resize=typeof host.ResizeObserver!=="undefined"?new host.ResizeObserver(measure):null;
  const opening=typeof host.MutationObserver!=="undefined"?new host.MutationObserver(begin):null;
  resize?.observe(timeline);opening?.observe(doc.documentElement,{attributes:true,attributeFilter:["data-rimba-opening"]});
  setup();media.addEventListener("change",setup);doc.addEventListener("invitation-open",begin);
  return()=>{
    disposed=true;observer?.disconnect();resize?.disconnect();opening?.disconnect();
    media.removeEventListener("change",setup);doc.removeEventListener("invitation-open",begin);
    clearStyles();
  };
}
