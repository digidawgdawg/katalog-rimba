import { useEffect, useRef, useState } from "react";
import PhotoLightbox,{type GalleryTrackProps} from "../../../../../../_shared/components/PhotoLightbox";
import type { Locale, Photo as PhotoData } from "../../lib/config-types";
import { asset } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { SceneEdges, SectionHeading } from "../Ornaments";
import {CarvedCorners} from "../DayakCraft";

export function DayakAlbum({photos,openPhoto,locale}:{locale:Locale}&GalleryTrackProps){
  const viewport=useRef<HTMLDivElement>(null),canvas=useRef<HTMLDivElement>(null);
  const [position,setPosition]=useState(0),[overflow,setOverflow]=useState(false);
  const drag=useRef<{x:number;y:number;left:number;pointer:number}|null>(null),dragged=useRef(false);
  const split=Math.ceil(photos.length/2),rows=[photos.slice(0,split),photos.slice(split)],en=locale==="en";
  const measure=()=>{const node=viewport.current;if(!node)return;const limit=node.scrollWidth-node.clientWidth;setOverflow(limit>1);setPosition(limit>0?Math.round(node.scrollLeft/limit*100):0);};
  useEffect(()=>{measure();const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;if(viewport.current)observer?.observe(viewport.current);if(canvas.current)observer?.observe(canvas.current);return()=>observer?.disconnect();},[photos.length]);
  const release=()=>{const node=viewport.current,start=drag.current;if(start&&node?.hasPointerCapture(start.pointer))node.releasePointerCapture(start.pointer);drag.current=null;};
  return <div className="dy-album" data-dayak-album data-photo-count={photos.length}>
    <div className="dy-album-viewport" ref={viewport} role="region" tabIndex={0} aria-label={en?"Two-row photo album":"Album foto dua baris"} onScroll={measure}
      onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(["ArrowLeft","ArrowRight","Home","End"].includes(event.key)){event.preventDefault();const node=event.currentTarget;node.scrollTo({left:event.key==="Home"?0:event.key==="End"?node.scrollWidth:node.scrollLeft+(event.key==="ArrowRight"?160:-160),behavior:"instant"});}}}
      onPointerDown={event=>{dragged.current=false;if(event.pointerType==="mouse"&&event.isPrimary&&event.button===0)drag.current={x:event.clientX,y:event.clientY,left:event.currentTarget.scrollLeft,pointer:event.pointerId};}}
      onPointerMove={event=>{const start=drag.current;if(!start)return;const dx=event.clientX-start.x,dy=event.clientY-start.y;if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){dragged.current=true;event.currentTarget.setPointerCapture(event.pointerId);event.currentTarget.scrollLeft=start.left-dx;event.preventDefault();}}}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={()=>{drag.current=null;}} onClickCapture={event=>{if(dragged.current){event.preventDefault();event.stopPropagation();dragged.current=false;}}}>
      <div className="dy-album-canvas" ref={canvas}>{rows.map((row,rowIndex)=>row.length>0&&<div className="dy-album-row" key={rowIndex} data-dayak-row={rowIndex+1} data-dy-reveal={rowIndex===0?"album-first":"album-second"}>{row.map((photo,index)=>{const photoIndex=rowIndex===0?index:split+index;return <button key={photo.src+photoIndex} type="button" className="dy-album-photo" style={{borderImageSource:`url(${asset("images/dayak-corners.webp")})`}} data-wide={rowIndex===0?index%3===1:index%3===0} data-photo={photoIndex} aria-label={`${en?"Enlarge photo":"Perbesar foto"} ${photoIndex+1}: ${photo.alt}`} onClick={event=>openPhoto(photoIndex,event.currentTarget)}><span className="dy-album-window"><img src={photo.src} alt={photo.alt||`${en?"Photo":"Foto"} ${photoIndex+1}`} draggable={false} loading="lazy" decoding="async" onError={event=>{event.currentTarget.style.display="none";}}/></span><CarvedCorners/></button>;})}</div>)}</div>
    </div>
    {overflow&&<div className="dy-album-scrubber"><input type="range" min={0} max={100} value={position} aria-label={en?"Gallery scroll position":"Posisi geser galeri"} onChange={event=>{const node=viewport.current;if(node)node.scrollLeft=(node.scrollWidth-node.clientWidth)*Number(event.target.value)/100;}}/></div>}
  </div>;
}
export default function GallerySection({photos,locale}:{photos:PhotoData[];locale:Locale}){const t=getCopy(locale);return <section className="dy-section dy-gallery"><SceneEdges/><SectionHeading>{t.gallery}</SectionHeading><PhotoLightbox photos={photos} prefix="dy" locale={locale} renderGallery={props=><DayakAlbum {...props} locale={locale}/>}/></section>;}
