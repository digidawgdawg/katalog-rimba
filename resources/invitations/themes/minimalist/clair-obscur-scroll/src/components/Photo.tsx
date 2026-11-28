import {useState} from 'react';
import {safeUrl} from '../lib/presentation.mjs';
export default function Photo({src,alt,priority=false,fallback='',motion}:{src?:string;alt:string;priority?:boolean;fallback?:string;motion?:'photo'|'cover-photo'|'album'|'portrait'|'story-photo'}){
  const [failed,setFailed]=useState('');const url=safeUrl(src,true);
  return url&&failed!==url?<img src={url} alt={alt} data-co-reveal={motion} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding="async" onError={()=>setFailed(url)}/>:fallback?<span className="co-photo-fallback" role="img" aria-label={alt}>{fallback}</span>:null;
}
