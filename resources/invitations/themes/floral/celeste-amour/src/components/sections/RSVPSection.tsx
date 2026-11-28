import { useRef, useState } from "react";
import type { Locale, Mode, ResponseData } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";
import { Flourish } from "../Ornaments";

export default function RSVPSection({locale,mode,guest,submitResponse,artwork,deadline}:{locale:Locale;mode:Mode;guest:string;artwork?:string;deadline?:string;submitResponse:(data:ResponseData)=>Promise<void>}){
  const t=getCopy(locale),lock=useRef(false);
  const [name,setName]=useState(guest),[attendance,setAttendance]=useState<"yes"|"no">("yes"),[guests,setGuests]=useState(1),[message,setMessage]=useState("");
  const [status,setStatus]=useState<"idle"|"pending"|"saved"|"error">("idle"),[feedback,setFeedback]=useState("");
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();if(mode==="private"||lock.current||status==="saved")return;
    if(!name.trim()||name.length>100||!Number.isInteger(guests)||guests<1||guests>10||message.length>1000){setStatus("error");setFeedback(t.invalid);return;}
    lock.current=true;setStatus("pending");setFeedback("");
    try{if(mode==="catalog"){await Promise.resolve();setFeedback(t.demoSaved);}else{await submitResponse({name:name.trim(),attendance,guests:attendance==="yes"?guests:1,message:message.trim()});setFeedback(t.saved);}setStatus("saved");}
    catch{setStatus("error");setFeedback(t.failed);}finally{lock.current=false;}
  }
  return <>{safeUrl(artwork,true)&&<figure className="ca-stationery"><img src={artwork} width={960} height={1200} alt="" aria-hidden="true" loading="lazy"/></figure>}<div className="ca-section-inner ca-rsvp"><h2>{t.rsvp}</h2><Flourish/>
    <div className="ca-reply-sheet">{deadline&&formatDate(deadline,locale)&&<p className="ca-reply-deadline">{locale==="en"?"Kindly reply before ":"Mohon konfirmasi sebelum "}<strong>{formatDate(deadline,locale)}</strong></p>}
    {mode!=="public"&&<p className="ca-form-note">{mode==="catalog"?t.demoForm:t.privateForm}</p>}
    <form onSubmit={submit} aria-busy={status==="pending"}><fieldset disabled={status==="pending"||status==="saved"}>
      <label htmlFor="ca-name">{t.name}</label><input id="ca-name" autoComplete="name" name="name" required maxLength={100} value={name} onChange={event=>setName(event.target.value)}/>
      <span className="ca-attendance-label" id="ca-attendance-label">{t.attendance}</span><div className="ca-attendance-choices" role="group" aria-labelledby="ca-attendance-label">{(["yes","no"] as const).map(value=><label key={value}><input type="radio" name="attendance" value={value} checked={attendance===value} onChange={()=>setAttendance(value)}/><span>{t[value]}</span></label>)}</div>
      {attendance==="yes"&&<><label htmlFor="ca-guests">{t.guests}</label><input id="ca-guests" name="guests" type="number" min={1} max={10} value={guests} required onChange={event=>setGuests(Number(event.target.value))}/></>}
      <label htmlFor="ca-message">{t.message}</label><textarea id="ca-message" name="message" rows={4} maxLength={1000} value={message} onChange={event=>setMessage(event.target.value)}/>
      <button className="ca-button" type="submit" disabled={mode==="private"}>{status==="pending"?t.sending:t.send}</button>
    </fieldset><p className="ca-feedback" aria-live="polite" role={status==="error"?"alert":"status"}>{feedback}</p></form></div></div></>;
}
