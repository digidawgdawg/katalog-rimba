import {Component,useEffect,useLayoutEffect,useRef,useState,useId,type ReactNode} from 'react';
import {mountMasterMotion} from '../lib/master-motion.mjs';
import {buildMasterFailureReport,masterSectionId,masterWhatsappUrl} from '../lib/master-motion-policy.mjs';

type Failure={kind:'media'|'rsvp'|'render';section:string};
type Policy={animation?:boolean|null;whatsapp?:string;locale?:string};

function FailureReport({failure,templateId,whatsapp,locale,close}:{failure:Failure;templateId:string;whatsapp?:string;locale?:string;close?:()=>void}){
  const id=useId(),english=locale==='en';
  const [report]=useState(()=>buildMasterFailureReport(templateId,failure.section,failure.kind));
  const [status,setStatus]=useState<'idle'|'copied'|'manual'>('idle');
  const url=masterWhatsappUrl(whatsapp,report);
  const label=failure.kind==='media'?(english?'Some media could not load. Invitation details remain available.':'Sebagian media gagal dimuat. Informasi undangan tetap tersedia.')
    :failure.kind==='rsvp'?(english?'Your response was not saved. Check your connection and try again.':'Konfirmasi belum tersimpan. Periksa koneksi dan coba lagi.')
    :(english?'The invitation could not be displayed. Please try again.':'Undangan gagal ditampilkan. Silakan coba lagi.');
  async function copy(){try{if(!navigator.clipboard?.writeText)throw new Error('clipboard unavailable');await navigator.clipboard.writeText(report);setStatus('copied');}catch{setStatus('manual');}}
  return <aside className="rimba-master-failure" data-master-failure aria-label={english?'Report a problem':'Laporan kendala'}>
    <p role="alert">{label}</p>
    <div className="rimba-master-failure-actions"><button type="button" onClick={copy}>{english?'Copy report':'Salin laporan'}</button>{url&&<a href={url} target="_blank" rel="noopener noreferrer">{english?'Report via WhatsApp':'Laporkan via WhatsApp'}</a>}</div>
    <p role="status">{status==='copied'?(english?'Report copied. Forward it to the developer.':'Laporan disalin. Anda dapat meneruskannya ke developer.')
      :status==='manual'?(english?'Copy the report below manually.':'Salin teks laporan di bawah secara manual.')
      :(english?'If the problem continues, include this report when contacting the developer.':'Jika kendala berulang, sertakan laporan ini saat menghubungi developer.')}</p>
    <details open={status==='manual'||undefined}><summary>{english?'Report details':'Detail laporan'}</summary><label htmlFor={id}>{english?'Report for the developer':'Laporan untuk developer'}</label><textarea id={id} readOnly rows={5} value={report} onFocus={event=>event.currentTarget.select()}/></details>
    {close?<button type="button" onClick={close}>{english?'Dismiss':'Tutup pemberitahuan'}</button>:<button type="button" onClick={()=>window.location.reload()}>{english?'Try again':'Coba lagi'}</button>}
  </aside>;
}

class MasterBoundary extends Component<{children:ReactNode;templateId:string;policy:Policy},{failed:boolean}>{
  state={failed:false};static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<main className="rimba-master-failed-page"><FailureReport templateId={this.props.templateId} failure={{kind:'render',section:'undangan'}} whatsapp={this.props.policy.whatsapp} locale={this.props.policy.locale}/></main>:this.props.children;}
}

/** Shared by built masters; no template artwork, palette or typography is replaced. */
export default function MasterMotionFrame({children,templateId}:{children:ReactNode;templateId:string}){
  const root=useRef<HTMLDivElement>(null),controller=useRef<ReturnType<typeof mountMasterMotion>|null>(null);
  const [policy,setPolicy]=useState<Policy>({}),latest=useRef(policy);latest.current=policy;
  const [failure,setFailure]=useState<Failure|null>(null),reported=useRef(new Set<string>());
  function report(value:Failure){const key=`${value.kind}:${value.section}`;if(reported.current.has(key))return;reported.current.add(key);setFailure(value);}
  useLayoutEffect(()=>{
    if(!root.current)return;
    controller.current=mountMasterMotion(root.current,{templateId,readPolicy:()=>latest.current});
    return()=>{controller.current?.destroy();controller.current=null;};
  },[templateId]);
  useLayoutEffect(()=>{controller.current?.update();},[policy]);
  useEffect(()=>{
    const channel=new URLSearchParams(location.search).get('channel')??'';
    let origin='';try{origin=new URL(document.referrer).origin;}catch{/* Standalone source demo has no parent configuration. */}
    const receive=(event:MessageEvent)=>{
      if(!/^[a-zA-Z0-9]{40}$/.test(channel)||origin!==location.origin||event.source!==window.parent||event.origin!==origin||event.data?.channel!==channel)return;
      const data=event.data;
      if(data.type==='RIMBA_RENDERER_CONFIG'&&data.config?.templateId===templateId&&['catalog','private','public'].includes(data.mode)){
        setPolicy({animation:typeof data.style?.animation==='boolean'?data.style.animation:null,whatsapp:typeof data.config?.support?.whatsapp==='string'?data.config.support.whatsapp:undefined,locale:data.config?.locale==='en'?'en':'id'});
      }
    };
    const failed=(event:Event)=>{const detail=(event as CustomEvent).detail;if(detail?.templateId===templateId&&detail.kind==='rsvp')report({kind:'rsvp',section:'rsvp'});};
    const detect=()=>{
      root.current?.querySelectorAll<HTMLElement>('[role="alert"]').forEach(alert=>{
        if(alert.closest('[data-master-failure]')||!/(?:gagal|belum (?:dapat|tersimpan)|terputus|failed|unable|cannot|could not|network error)/i.test(alert.textContent??''))return;
        const section=masterSectionId(alert.closest('[data-slide-id],section')?.getAttribute('data-slide-id')||alert.closest('section')?.id);
        report({kind:section==='rsvp'?'rsvp':'render',section});
      });
    };
    const observer=typeof MutationObserver==='undefined'?null:new MutationObserver(detect);
    if(root.current)observer?.observe(root.current,{childList:true,subtree:true,characterData:true});detect();
    window.addEventListener('message',receive);document.addEventListener('rimba-master-failure',failed);
    return()=>{observer?.disconnect();window.removeEventListener('message',receive);document.removeEventListener('rimba-master-failure',failed);};
  },[templateId]);
  return <div ref={root} data-master-contract={templateId} style={{display:'contents'}} onErrorCapture={event=>{
    const media=event.target as HTMLElement;
    if(media.tagName!=='VIDEO'&&!(media.tagName==='IMG'&&media.getAttribute('alt')))return;
    const section=masterSectionId(media.closest('[data-slide-id]')?.getAttribute('data-slide-id')||media.closest('section')?.id);
    if(media.tagName==='VIDEO')document.dispatchEvent(new CustomEvent('invitation-video-stop'));
    report({kind:'media',section});
  }}><MasterBoundary templateId={templateId} policy={policy}>{children}</MasterBoundary>{failure&&<FailureReport key={`${failure.kind}:${failure.section}`} failure={failure} templateId={templateId} whatsapp={policy.whatsapp} locale={policy.locale} close={()=>setFailure(null)}/>}</div>;
}
