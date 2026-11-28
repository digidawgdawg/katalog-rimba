import {forwardRef,useEffect,useRef,useState,type VideoHTMLAttributes} from 'react';
import {safeUrl} from '../lib/invitation-presentation.mjs';
import {youtubeVideoId,youtubeEmbedUrl,youtubeWatchUrl} from '../lib/youtube-video.mjs';

/** Keep local demo/legacy videos native; load a trusted YouTube frame after a guest's click. */
const InvitationVideo=forwardRef<HTMLVideoElement,VideoHTMLAttributes<HTMLVideoElement>>(function InvitationVideo(props,ref){
  const {src,poster,className,style,title}=props,id=youtubeVideoId(src);
  const [activeId,setActiveId]=useState(''),[english,setEnglish]=useState(false);
  const container=useRef<HTMLDivElement>(null),playing=useRef(false);
  const active=!!id&&activeId===id;
  useEffect(()=>{
    if(!id)return;
    setEnglish(container.current?.closest('[lang]')?.getAttribute('lang')==='en');
    const stop=()=>{if(playing.current){playing.current=false;setActiveId('');document.dispatchEvent(new CustomEvent('invitation-video-stop'));}};
    const hide=()=>{if(document.hidden)stop();};
    const node=container.current,observer=node&&typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{if(!entries.some(entry=>entry.isIntersecting))stop();},{root:node.closest('[data-scroll-reader]'),threshold:.05}):null;
    if(node)observer?.observe(node);document.addEventListener('visibilitychange',hide);
    return()=>{stop();observer?.disconnect();document.removeEventListener('visibilitychange',hide);};
  },[id]);
  if(!id)return safeUrl(src,true)?<video {...props} ref={ref}/>:null;
  const watch=youtubeWatchUrl(src),image=safeUrl(poster,true),label=english?'Play prewedding video':'Putar video prewedding';
  return <div ref={container} className={className} data-youtube-video={id} data-slide-interactive style={{...style,width:'100%',display:'block'}}>
    <div style={{position:'relative',width:'100%',aspectRatio:'16 / 9',minHeight:200,overflow:'hidden',background:'#171310',color:'#fff'}}>
      {active?<iframe src={youtubeEmbedUrl(src)} title={title||props['aria-label']||label} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" style={{position:'absolute',inset:0,width:'100%',height:'100%',border:0}}/>:<button type="button" aria-label={label} onClick={()=>{playing.current=true;setActiveId(id);document.dispatchEvent(new CustomEvent('invitation-video-play'));}} style={{position:'absolute',inset:0,width:'100%',height:'100%',minHeight:44,border:0,padding:24,background:'transparent',color:'inherit',display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:12,cursor:'pointer',font:'inherit'}}>
        {image&&<img src={image} alt="" loading="lazy" decoding="async" style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:.48}}/>}
        <svg viewBox="0 0 64 64" width="56" height="56" fill="none" aria-hidden="true" style={{position:'relative'}}><circle cx="32" cy="32" r="29" stroke="currentColor"/><path d="m26 20 19 12-19 12Z" fill="currentColor"/></svg><span style={{position:'relative',fontSize:14}}>{label}</span>
      </button>}
    </div>
    <a href={watch} target="_blank" rel="noopener" style={{display:'inline-flex',alignItems:'center',minHeight:44,padding:'8px 0',fontSize:13,color:'inherit',textDecoration:'underline',textUnderlineOffset:4}}>{english?'Watch on YouTube':'Tonton di YouTube'}</a>
  </div>;
});
export default InvitationVideo;
