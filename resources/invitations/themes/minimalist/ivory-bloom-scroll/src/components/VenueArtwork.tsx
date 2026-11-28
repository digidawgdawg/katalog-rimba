import { useState } from "react";
import type { Locale, Photo } from "../lib/config-types";
import { asset, safeUrl } from "../lib/presentation.mjs";

export default function VenueArtwork({photo,venue,locale}:{photo?:Photo;venue:string;locale:Locale}){
  const [failed,setFailed]=useState("");
  const source=safeUrl(photo?.src??"",true),assigned=Boolean(source&&source!==failed);
  return <figure className="iv-venue-artwork" data-ib-reveal="photo">
    <div className="iv-venue-image"><img src={assigned?source:asset("images/ivory-celebration-garden.webp")} alt={assigned?(photo?.alt||venue):""} width={960} height={1200} loading="lazy" decoding="async" onError={assigned?()=>setFailed(source):undefined}/></div>
    {!assigned&&<figcaption>{locale==="id"?"Ilustrasi taman perayaan":"Celebration garden illustration"}</figcaption>}
  </figure>;
}
