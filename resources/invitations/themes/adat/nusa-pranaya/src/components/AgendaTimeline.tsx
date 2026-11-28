import {useLayoutEffect,useRef,useState} from 'react';

type Point={x:number;y:number};
type Item={time:string;title:string};

export function agendaPath(points:Point[]):string{
  if(points.length<2||points.some(point=>!Number.isFinite(point.x)||!Number.isFinite(point.y))||points.at(-1)!.y<=points[0].y)return '';
  return points.map((point,index)=>`${index?'L':'M'}${point.x} ${point.y}`).join(' ');
}

export default function AgendaTimeline({items}:{items:Item[]}){
  const list=useRef<HTMLOListElement>(null),[geometry,setGeometry]=useState({path:'',height:1});
  const revision=JSON.stringify(items);
  useLayoutEffect(()=>{
    const node=list.current;if(!node)return;
    let active=true;
    const measure=()=>{
      if(!active)return;
      const points=Array.from(node.querySelectorAll<HTMLElement>('.np-agenda-marker')).map(marker=>{
        const row=marker.parentElement!;
        return{x:row.offsetLeft+marker.offsetLeft+marker.offsetWidth/2,y:row.offsetTop+marker.offsetTop+marker.offsetHeight/2};
      });
      const path=agendaPath(points),height=Math.max(1,node.offsetHeight);
      setGeometry(previous=>previous.path===path&&previous.height===height?previous:{path,height});
    };
    const view=node.ownerDocument.defaultView;
    const observer=view?.ResizeObserver?new view.ResizeObserver(measure):null;
    measure();observer?.observe(node);view?.addEventListener('resize',measure);node.ownerDocument.fonts?.ready.then(measure);
    return()=>{active=false;observer?.disconnect();view?.removeEventListener('resize',measure);};
  },[revision]);
  return <div className="np-agenda-timeline" data-np-motion-skip>
    {items.length>1&&<svg className="np-agenda-line" viewBox={`0 0 14 ${geometry.height}`} preserveAspectRatio="none" fill="none" aria-hidden="true" data-np-reveal="line"><path className="np-agenda-path" d={geometry.path} pathLength="1" stroke="currentColor" strokeWidth="1"/></svg>}
    <ol className="np-agenda-list" ref={list}>{items.map((item,index)=><li key={index}><span className="np-agenda-marker" aria-hidden="true"/><div data-np-reveal="copy">{item.time&&<time>{item.time}</time>}<p>{item.title}</p></div></li>)}</ol>
  </div>;
}
