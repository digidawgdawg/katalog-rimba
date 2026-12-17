import { useEffect, useRef, useState } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { asset } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { DoubleHappiness, LatticeCorners, LineIcon, Peonies, SectionTitle, motionProps } from "../Ornaments";

const WIDTH=1080,HEIGHT=1920,MAX_INPUT=25*1024*1024;
type Status="idle"|"working"|"ready"|"error";

function loadImage(src:string){return new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();image.decoding="async";image.onload=()=>resolve(image);image.onerror=reject;image.src=src;});}

/** Decode with EXIF orientation applied by the browser, then let the canvas downscale it. */
async function decode(file:File):Promise<CanvasImageSource&{width:number;height:number}>{
  if(typeof createImageBitmap==="function"){try{return await createImageBitmap(file,{imageOrientation:"from-image"});}catch{/* fall back to an <img> decode */}}
  const url=URL.createObjectURL(file);try{return await loadImage(url);}finally{URL.revokeObjectURL(url);}
}

/** Composes the keepsake on the guest's device; nothing is uploaded. Ornaments are same-origin so the canvas stays untainted. */
async function compose(file:File,config:InvitationConfig):Promise<Blob>{
  const photo=await decode(file),canvas=document.createElement("canvas");canvas.width=WIDTH;canvas.height=HEIGHT;
  const context=canvas.getContext("2d");if(!context)throw new Error("canvas");
  const style=getComputedStyle(document.documentElement),dark=style.getPropertyValue("--dark").trim()||"#0E1640",gold=style.getPropertyValue("--gold").trim()||"#B8955A",paper=style.getPropertyValue("--bg").trim()||"#FBF8EF";
  context.fillStyle=dark;context.fillRect(0,0,WIDTH,HEIGHT);
  const box={x:90,y:150,w:900,h:1380},scale=Math.max(box.w/photo.width,box.h/photo.height),w=photo.width*scale,h=photo.height*scale;
  context.save();context.beginPath();context.rect(box.x,box.y,box.w,box.h);context.clip();context.drawImage(photo,box.x+(box.w-w)/2,box.y+(box.h-h)/2,w,h);context.restore();
  if("close" in photo&&typeof photo.close==="function")photo.close();
  context.strokeStyle=gold;context.lineWidth=4;context.strokeRect(box.x-14,box.y-14,box.w+28,box.h+28);context.lineWidth=1.5;context.strokeRect(box.x-26,box.y-26,box.w+52,box.h+52);
  const [corner,left,right]=await Promise.all(["lattice-corner","peony-left","peony-right"].map(name=>loadImage(asset(`images/${name}.webp`))));
  const cw=260,ch=cw*corner.height/corner.width;
  context.save();context.translate(box.x-40+cw,box.y-40);context.scale(-1,1);context.drawImage(corner,0,0,cw,ch);context.restore();context.drawImage(corner,box.x+box.w+40-cw,box.y-40,cw,ch);
  const pw=360;context.drawImage(left,box.x-70,box.y+box.h-pw*left.height/left.width+60,pw,pw*left.height/left.width);context.drawImage(right,box.x+box.w-pw+70,box.y+box.h-pw*right.height/right.width+60,pw,pw*right.height/right.width);
  context.textAlign="center";context.fillStyle=paper;context.font=`500 92px "Cormorant Garamond", Georgia, serif`;
  context.fillText(`${config.couple.groom.name} & ${config.couple.bride.name}`,WIDTH/2,1690,WIDTH-120);
  context.fillStyle=gold;context.font=`400 38px Jost, Arial, sans-serif`;context.fillText(config.couple.hashtag||"",WIDTH/2,1770,WIDTH-120);
  return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("export")),"image/png"));
}

export default function PhotoFrameSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale),input=useRef<HTMLInputElement>(null);
  const [status,setStatus]=useState<Status>("idle"),[preview,setPreview]=useState(""),[blob,setBlob]=useState<Blob|null>(null),[feedback,setFeedback]=useState("");
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview);},[preview]);
  async function choose(file?:File){
    if(!file)return;
    if(!file.type.startsWith("image/")||file.size>MAX_INPUT){setStatus("error");setFeedback(t.frameError);return;}
    setStatus("working");setFeedback(t.frameWorking);
    try{const result=await compose(file,config);setBlob(result);setPreview(URL.createObjectURL(result));setStatus("ready");setFeedback("");}
    catch{setStatus("error");setFeedback(t.frameError);}
    finally{if(input.current)input.current.value="";}
  }
  const filename=`${config.couple.groom.name}-${config.couple.bride.name}-kenangan.png`.replace(/[^\w.-]+/g,"-").toLowerCase();
  async function share(){
    if(!blob)return;const file=new File([blob],filename,{type:"image/png"});
    try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],text:config.couple.hashtag});setFeedback(t.frameShared);return;}}catch(error){if((error as DOMException)?.name==="AbortError")return;}
    save();
  }
  function save(){if(!preview)return;const link=document.createElement("a");link.href=preview;link.download=filename;link.click();setFeedback(t.frameSaved);}
  const info=config.entitlements.customStyle?config.guestInfo:null;
  return <div className="eh-frame">
    {/* Reference "Wedding Filter": title fade-up 1200, preview fade-up 1700/400, button fade-up 1200/400. */}
    <SectionTitle title={t.guestinfo} lead={t.frameTitle} reveal="fade-up" duration={1200}/>
    <div className="eh-frame-preview" {...motionProps({reveal:"fade-up",duration:1700,delay:400})} data-status={status} aria-label={t.framePreview} role="img">
      {preview?<img src={preview} alt="" width={WIDTH} height={HEIGHT}/>:<div className="eh-frame-sample" aria-hidden="true"><LatticeCorners/><span className="eh-frame-window"><DoubleHappiness/></span><Peonies/><strong>{config.couple.groom.name} &amp; {config.couple.bride.name}</strong>{config.couple.hashtag&&<small>{config.couple.hashtag}</small>}</div>}
    </div>
    <input ref={input} id="eh-frame-file" className="eh-visually-hidden" type="file" accept="image/*" onChange={event=>void choose(event.target.files?.[0])}/>
    <div className="eh-frame-actions" {...motionProps({reveal:"fade-up",duration:1200,delay:400})}>
      {status==="ready"?<><button type="button" className="eh-button" onClick={()=>void share()}><LineIcon kind="share"/>{t.frameShare}</button><button type="button" className="eh-button eh-button-outline" onClick={save}><LineIcon kind="download"/>{t.frameSave}</button><button type="button" className="eh-text-link" onClick={()=>input.current?.click()}>{t.frameReset}</button></>
        :<button type="button" className="eh-button" disabled={status==="working"} onClick={()=>input.current?.click()}><LineIcon kind="camera"/>{status==="working"?t.frameWorking:t.frameCreate}</button>}
    </div>
    <p className="eh-feedback" role="status" aria-live="polite">{feedback}</p>
    <p className="eh-note">{t.frameNote}</p>
    {info&&(info.transport||info.accommodation||info.note)&&<div className="eh-guest-info">
      {info.transport&&<article><LineIcon kind="transport"/><div><h3>{t.transport}</h3><p>{info.transport}</p></div></article>}
      {info.accommodation&&<article><LineIcon kind="hotel"/><div><h3>{t.accommodation}</h3><p>{info.accommodation}</p></div></article>}
      {info.note&&<article><LineIcon kind="note"/><div><h3>{t.note}</h3><p>{info.note}</p></div></article>}
    </div>}
  </div>;
}
