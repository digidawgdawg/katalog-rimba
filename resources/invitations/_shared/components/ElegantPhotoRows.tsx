import { useEffect, useRef, useState } from "react";
import type { GalleryTrackProps } from "./PhotoLightbox";

type GalleryTheme="ov"|"sg"|"tc";

function FrameCorner({prefix,bottom=false}:{prefix:GalleryTheme;bottom?:boolean}){
  if(prefix==="tc")return <svg className={`elegant-frame-corner${bottom?" elegant-frame-corner-bottom":""}`} data-frame-style="royal" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path className="elegant-frame-paper" d="M0 0H40L0 40Z" stroke="none"/><path d="M4 32V4h28M9 29V9h20M15 21l6-6 6 6-6 6-6-6Z"/><path d="M21 10v5m-11 6h5m12 0h5m-11 6v5"/><circle cx="21" cy="21" r="2" fill="currentColor" stroke="none"/></svg>;
  return <svg className={`elegant-frame-corner${bottom?" elegant-frame-corner-bottom":""}`} data-frame-botanical={prefix==="ov"?"olive":"eucalyptus"} viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" aria-hidden="true"><path className="elegant-frame-paper" d="M0 0H40L0 40Z" stroke="none"/><path d="M7 34Q18 20 34 7"/>{prefix==="ov"?<g fill="currentColor" fillOpacity=".16"><path d="M14 27C4 25 4 16 9 15C15 15 17 21 14 27ZM17 25C19 17 27 18 28 22C27 27 22 28 17 25ZM24 17C16 15 16 7 20 6C25 7 27 12 24 17ZM27 14C30 6 37 7 37 11C35 15 31 17 27 14Z"/></g>:<g fill="currentColor" fillOpacity=".13"><ellipse cx="11" cy="25" rx="5" ry="4" transform="rotate(40 11 25)"/><ellipse cx="22" cy="24" rx="5.5" ry="4" transform="rotate(-18 22 24)"/><ellipse cx="23" cy="11" rx="4.5" ry="5" transform="rotate(-25 23 11)"/><ellipse cx="32" cy="13" rx="5" ry="3.5" transform="rotate(-25 32 13)"/></g>}</svg>;
}

/** Both rows share one native scroll position so the album can also be scrubbed by keyboard. */
export default function ElegantPhotoRows({photos,openPhoto,prefix,locale}:{prefix:GalleryTheme;locale:"id"|"en"}&GalleryTrackProps){
  const viewport=useRef<HTMLDivElement>(null),canvas=useRef<HTMLDivElement>(null);
  const drag=useRef<{x:number;y:number;left:number;pointer:number}|null>(null),dragged=useRef(false);
  const [position,setPosition]=useState(0),[overflow,setOverflow]=useState(false);
  const split=Math.ceil(photos.length/2),rows=[photos.slice(0,split),photos.slice(split)],en=locale==="en";
  function measure(){const node=viewport.current;if(!node)return;const limit=node.scrollWidth-node.clientWidth;setOverflow(limit>1);setPosition(limit>0?Math.round(node.scrollLeft/limit*100):0);}
  useEffect(()=>{measure();const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;if(viewport.current)observer?.observe(viewport.current);if(canvas.current)observer?.observe(canvas.current);return()=>observer?.disconnect();},[photos.length]);
  function release(){const node=viewport.current,active=drag.current;if(active&&node?.hasPointerCapture(active.pointer))node.releasePointerCapture(active.pointer);node?.removeAttribute("data-gallery-dragging");drag.current=null;}
  return <div className="elegant-gallery" data-elegant-gallery data-elegant-theme={prefix} data-photo-count={photos.length}>
    <div className="elegant-gallery-viewport" ref={viewport} tabIndex={0} role="region" aria-label={en?"Two-row photo gallery":"Galeri foto dua baris"} onScroll={measure}
      onKeyDown={event=>{if(event.target!==event.currentTarget)return;const node=event.currentTarget;if(["ArrowLeft","ArrowRight","Home","End"].includes(event.key)){event.preventDefault();const left=event.key==="Home"?0:event.key==="End"?node.scrollWidth:node.scrollLeft+(event.key==="ArrowRight"?180:-180);node.scrollTo({left,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});}}}
      onPointerDown={event=>{if(event.pointerType==="mouse"&&event.isPrimary&&event.button===0){dragged.current=false;drag.current={x:event.clientX,y:event.clientY,left:event.currentTarget.scrollLeft,pointer:event.pointerId};}}}
      onPointerMove={event=>{const start=drag.current;if(!start)return;const dx=event.clientX-start.x,dy=event.clientY-start.y;if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){dragged.current=true;event.currentTarget.setAttribute("data-gallery-dragging","true");event.currentTarget.setPointerCapture(event.pointerId);event.currentTarget.scrollLeft=start.left-dx;event.preventDefault();}}}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={()=>{drag.current=null;}}
      onClickCapture={event=>{if(dragged.current){event.preventDefault();event.stopPropagation();dragged.current=false;}}}>
      <div className="elegant-gallery-canvas" ref={canvas}>
        {rows.map((row,rowIndex)=>row.length>0&&<div className="elegant-gallery-row" data-elegant-row={rowIndex+1} {...(prefix==="tc"?{"data-twilight-reveal":"gallery-row","data-twilight-step":String(rowIndex)}:{})} key={rowIndex}>{row.map((photo,index)=>{const photoIndex=rowIndex===0?index:split+index;return <button key={`${photo.src}-${photoIndex}`} type="button" className={`${prefix}-gallery-photo`} data-elegant-photo data-wide={rowIndex===0?index%3===1:index%3===0} data-photo={photoIndex} aria-label={`${en?"Enlarge photo":"Perbesar foto"} ${photoIndex+1}: ${photo.alt|| (en?"Our memories":"Kenangan kami")}`} onClick={event=>openPhoto(photoIndex,event.currentTarget)}><span className="elegant-photo-window"><img src={photo.src} alt={photo.alt||`${en?"Photo":"Foto"} ${photoIndex+1}`} loading="lazy" decoding="async" draggable={false} onError={event=>{event.currentTarget.style.display="none";}}/></span><FrameCorner prefix={prefix}/><FrameCorner prefix={prefix} bottom/></button>;})}</div>)}
      </div>
    </div>
    {overflow&&<div className="elegant-gallery-scrubber"><input type="range" min={0} max={100} step={1} value={position} aria-label={en?"Gallery scroll position":"Posisi geser galeri"} onChange={event=>{const node=viewport.current;if(node)node.scrollLeft=(node.scrollWidth-node.clientWidth)*Number(event.target.value)/100;}}/></div>}
  </div>;
}
