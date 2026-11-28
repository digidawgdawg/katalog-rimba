import { useRef, useState } from "react";
import type { Locale, Mode, ResponseData } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { formatDate, safeUrl } from "../../lib/presentation.mjs";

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
  return <>{safeUrl(artwork,true)&&<figure className="enr-stationery"><img src={artwork} width={960} height={1200} alt="" aria-hidden="true" loading="lazy"/></figure>}<div className="enr-section-inner enr-rsvp"><h2>{t.rsvp}</h2>{deadline&&formatDate(deadline,locale)&&<p className="enr-form-note">{locale==="en"?"Kindly reply before ":"Mohon konfirmasi sebelum "}{formatDate(deadline,locale)}</p>}{mode!=="public"&&<p className="enr-form-note">{mode==="catalog"?t.demoForm:t.privateForm}</p>}<form onSubmit={submit} aria-busy={status==="pending"}><fieldset disabled={status==="pending"||status==="saved"}><label htmlFor="enr-name">{t.name}</label><input id="enr-name" autoComplete="name" name="name" required maxLength={100} value={name} onChange={event=>setName(event.target.value)}/><label htmlFor="enr-attendance">{t.attendance}</label><select id="enr-attendance" name="attendance" value={attendance} onChange={event=>setAttendance(event.target.value as "yes"|"no")}><option value="yes">{t.yes}</option><option value="no">{t.no}</option></select>{attendance==="yes"&&<><label htmlFor="enr-guests">{t.guests}</label><input id="enr-guests" name="guests" type="number" min={1} max={10} value={guests} required onChange={event=>setGuests(Number(event.target.value))}/></>}<label htmlFor="enr-message">{t.message}</label><textarea id="enr-message" name="message" rows={4} maxLength={1000} value={message} onChange={event=>setMessage(event.target.value)}/><button className="enr-button" type="submit" disabled={mode==="private"}>{status==="pending"?t.sending:t.send}</button></fieldset><p className="enr-feedback" role={status==="error"?"alert":"status"}>{feedback}</p></form></div></>;
}
