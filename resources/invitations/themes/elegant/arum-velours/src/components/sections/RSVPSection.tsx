import { useRef, useState } from "react";
import type { Locale, Mode, ResponseData } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { formatDate } from "../../lib/presentation.mjs";
import { FloralSpray, Icon, SectionHeading } from "../Ornaments";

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
  return <div className="ar-section-inner ar-rsvp"><SectionHeading title={t.rsvp}/><p>{locale==="id"?"Kehadiran dan doa Anda melengkapi kebahagiaan kami.":"Your presence and wishes complete our celebration."}</p>
    {deadline&&<p className="ar-rsvp-deadline">{locale==="id"?"Mohon konfirmasi sebelum":"Kindly reply by"}<time dateTime={deadline}>{formatDate(deadline+"T12:00:00+07:00",locale)}</time></p>}
    {mode!=="public"&&<p className="ar-form-note">{mode==="catalog"?t.demoForm:t.privateForm}</p>}
    <form onSubmit={submit} aria-busy={status==="pending"} aria-describedby="ar-rsvp-feedback"><FloralSpray className="ar-rsvp-spray"/><Icon kind="envelope" className="ar-rsvp-icon"/><fieldset disabled={status==="pending"||status==="saved"}>
      <div className="ar-form-fields">
        <div className="ar-form-field"><label htmlFor="ar-name">{t.name}</label><input id="ar-name" autoComplete="name" name="name" required maxLength={100} value={name} onChange={event=>setName(event.target.value)}/></div>
        <fieldset className="ar-attendance"><legend>{t.attendance}</legend><label><input type="radio" name="attendance" value="yes" checked={attendance==="yes"} onChange={()=>setAttendance("yes")}/><span>{t.yes}</span></label><label><input type="radio" name="attendance" value="no" checked={attendance==="no"} onChange={()=>setAttendance("no")}/><span>{t.no}</span></label></fieldset>
        {attendance==="yes"&&<div className="ar-form-field"><label htmlFor="ar-guests">{t.guests}</label><input id="ar-guests" name="guests" type="number" inputMode="numeric" step={1} min={1} max={10} value={guests} required onChange={event=>setGuests(Number(event.target.value))}/></div>}
        <div className="ar-form-field"><label htmlFor="ar-message">{t.message}</label><textarea id="ar-message" name="message" rows={4} maxLength={1000} placeholder={locale==="id"?"Tuliskan doa dan harapan Anda?":"Share your wishes for us?"} value={message} onChange={event=>setMessage(event.target.value)}/></div>
      </div>
      <button className="ar-button" type="submit" disabled={mode==="private"}>{status==="pending"?t.sending:t.send}</button>
    </fieldset><p id="ar-rsvp-feedback" className="ar-feedback" role={status==="error"?"alert":"status"}>{feedback}</p></form>
  </div>;
}
