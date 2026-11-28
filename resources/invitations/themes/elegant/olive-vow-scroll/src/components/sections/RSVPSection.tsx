import { useRef, useState } from "react";
import type { Locale, Mode, ResponseData } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { formatDate } from "../../lib/presentation.mjs";

export default function RSVPSection({locale,mode,guest,submitResponse,deadline=""}:{locale:Locale;mode:Mode;guest:string;deadline?:string;submitResponse:(data:ResponseData)=>Promise<void>}){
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
  return <><div className="ov-section-inner ov-rsvp"><h2 data-ol-reveal="type">{t.rsvp}</h2>{deadline&&<p className="ov-rsvp-deadline">{locale==="id"?"Mohon konfirmasi sebelum":"Kindly reply by"}<br/><time dateTime={deadline}>{formatDate(deadline+"T12:00:00+07:00",locale)}</time></p>}{mode!=="public"&&<p className="ov-form-note">{mode==="catalog"?t.demoForm:t.privateForm}</p>}<form onSubmit={submit} aria-busy={status==="pending"}><fieldset disabled={status==="pending"||status==="saved"}><label htmlFor="ov-name">{t.name}</label><input id="ov-name" autoComplete="name" name="name" required maxLength={100} value={name} onChange={event=>setName(event.target.value)}/><label htmlFor="ov-attendance">{t.attendance}</label><select id="ov-attendance" name="attendance" value={attendance} onChange={event=>setAttendance(event.target.value as "yes"|"no")}><option value="yes">{t.yes}</option><option value="no">{t.no}</option></select>{attendance==="yes"&&<><label htmlFor="ov-guests">{t.guests}</label><input id="ov-guests" name="guests" type="number" min={1} max={10} value={guests} required onChange={event=>setGuests(Number(event.target.value))}/></>}<label htmlFor="ov-message">{t.message}</label><textarea id="ov-message" name="message" rows={4} maxLength={1000} value={message} onChange={event=>setMessage(event.target.value)}/><button className="ov-button" type="submit" disabled={mode==="private"}>{status==="pending"?t.sending:t.send}</button></fieldset><p className="ov-feedback" role={status==="error"?"alert":"status"}>{feedback}</p></form></div></>;
}
