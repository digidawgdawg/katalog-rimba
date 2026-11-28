import { useEffect, useRef, useState, type CSSProperties } from "react";
import PhotoLightbox, { type GalleryTrackProps } from "../../../../../../_shared/components/PhotoLightbox";
import type { InvitationConfig } from "../../lib/config-types";
import { asset, Ornament, Section } from "../Decor";

type Placement = { column:number; row:number; columns:number; rows:number };
const pattern:Placement[] = [
  {column:1,row:1,columns:1,rows:1}, {column:2,row:1,columns:2,rows:1},
  {column:4,row:1,columns:2,rows:2}, {column:1,row:2,columns:2,rows:1},
  {column:3,row:2,columns:1,rows:1}, {column:1,row:3,columns:1,rows:1},
  {column:2,row:3,columns:2,rows:1}, {column:4,row:3,columns:2,rows:1},
  {column:6,row:1,columns:1,rows:1}, {column:7,row:1,columns:1,rows:1},
  {column:6,row:2,columns:2,rows:1},
];

/** Preserve the uploaded order while fitting each group to the supplied Adat wireframe. */
export function collagePlacement(index:number,count:number):Placement {
  if(count===1)return {column:1,row:1,columns:3,rows:2};
  if(count===2)return {column:index*2+1,row:1,columns:2,rows:2};
  if(count===3)return index===2?{column:3,row:1,columns:2,rows:2}:{column:1,row:index+1,columns:2,rows:1};
  if(count===4){const compact=[{column:1,row:1,columns:1,rows:1},{column:2,row:1,columns:1,rows:1},{column:3,row:1,columns:2,rows:2},{column:1,row:2,columns:2,rows:1}];return compact[index];}
  const slot=pattern[index%pattern.length];
  return {...slot,column:slot.column+Math.floor(index/pattern.length)*7};
}

export function MelayuCollage({photos,openPhoto,locale}:{locale:InvitationConfig["locale"]}&GalleryTrackProps){
  const viewport=useRef<HTMLDivElement>(null),canvas=useRef<HTMLDivElement>(null),drag=useRef<{x:number;y:number;left:number;pointer:number}|null>(null),dragged=useRef(false);
  const [position,setPosition]=useState(0),[overflow,setOverflow]=useState(false),en=locale==="en";
  const placements=photos.map((_,index)=>collagePlacement(index,photos.length));
  const columns=Math.max(1,...placements.map(slot=>slot.column+slot.columns-1)),rows=photos.length<=5?2:3;
  const measure=()=>{const node=viewport.current;if(!node)return;const limit=node.scrollWidth-node.clientWidth;setOverflow(limit>1);setPosition(limit>0?Math.round(node.scrollLeft/limit*100):0);};
  useEffect(()=>{measure();const observer=typeof ResizeObserver==="undefined"?null:new ResizeObserver(measure);if(viewport.current)observer?.observe(viewport.current);if(canvas.current)observer?.observe(canvas.current);return()=>observer?.disconnect();},[photos.length]);
  const release=()=>{const node=viewport.current,start=drag.current;if(node&&start&&node.hasPointerCapture(start.pointer))node.releasePointerCapture(start.pointer);drag.current=null;};
  return <div className="ml-collage" data-photo-count={photos.length}>
    <div className="ml-collage-viewport" ref={viewport} role="region" tabIndex={0} aria-label={en?"Three-row wedding photo collage":"Kolase foto pernikahan tiga baris"} onScroll={measure}
      onKeyDown={event=>{if(event.target!==event.currentTarget||!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;event.preventDefault();event.currentTarget.dataset.galleryInput="keyboard";event.currentTarget.scrollTo({left:event.key==="Home"?0:event.key==="End"?event.currentTarget.scrollWidth:event.currentTarget.scrollLeft+(event.key==="ArrowRight"?180:-180),behavior:"instant"});}}
      onPointerDown={event=>{dragged.current=false;delete event.currentTarget.dataset.galleryInput;if(event.pointerType==="mouse"&&event.isPrimary&&event.button===0)drag.current={x:event.clientX,y:event.clientY,left:event.currentTarget.scrollLeft,pointer:event.pointerId};}}
      onPointerMove={event=>{const start=drag.current;if(!start)return;const dx=event.clientX-start.x,dy=event.clientY-start.y;if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)){dragged.current=true;event.currentTarget.setPointerCapture(event.pointerId);event.currentTarget.scrollLeft=start.left-dx;event.preventDefault();}}}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={()=>{drag.current=null;}} onClickCapture={event=>{if(dragged.current){event.preventDefault();event.stopPropagation();dragged.current=false;}}}>
      <div className="ml-collage-canvas" ref={canvas} style={{"--ml-collage-columns":columns,"--ml-collage-rows":rows} as CSSProperties}>
        {photos.map((photo,index)=>{const slot=placements[index];return <button key={photo.src+index} type="button" className="ml-collage-photo" data-photo={index} data-gallery-shape={slot.rows===2?"tall":slot.columns===2?"wide":"portrait"} data-ml-reveal="photo" style={{gridColumn:`${slot.column} / span ${slot.columns}`,gridRow:`${slot.row} / span ${slot.rows}`,borderImageSource:`url(${asset("melayu-gallery-frame-v5")})`}} aria-label={`${en?"Enlarge photo":"Perbesar foto"} ${index+1}: ${photo.alt}`} onClick={event=>openPhoto(index,event.currentTarget)}>
          <span className="ml-collage-window"><img src={photo.src} alt={photo.alt||(en?`Memory ${index+1}`:`Kenangan ${index+1}`)} loading="lazy" decoding="async" draggable={false} onError={event=>{event.currentTarget.hidden=true;}}/></span>
        </button>;})}
      </div>
    </div>
    {overflow&&<div className="ml-collage-controls"><label className="ml-collage-range"><span>{en?"Scroll through our memories":"Geser untuk melihat kenangan"}</span><input type="range" min={0} max={100} value={position} aria-label={en?"Gallery scroll position":"Posisi geser galeri"} onChange={event=>{const node=viewport.current;if(node){node.dataset.galleryInput="keyboard";node.scrollLeft=(node.scrollWidth-node.clientWidth)*Number(event.target.value)/100;}}}/></label></div>}
  </div>;
}

export default function GallerySection({photos,locale}:{photos:InvitationConfig["gallery"];locale:InvitationConfig["locale"]}){
  return <Section className="ml-gallery-section" scene="flowerbed">
    <div className="ml-gallery-heading"><Ornament name="melayu-gallery-garland-v5" className="ml-gallery-garland"/><h2 className="ml-title" data-ml-reveal="heading">{locale==="en"?"Treasured moments":"Kenangan Terindah"}</h2></div>
    <PhotoLightbox photos={photos} locale={locale} prefix="ml" renderGallery={props=><MelayuCollage {...props} locale={locale}/>}/>
  </Section>;
}
