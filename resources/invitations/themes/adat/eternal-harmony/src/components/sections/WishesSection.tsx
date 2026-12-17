import { useRef, useState, type FormEvent } from "react";
import type { Locale, Mode, ResponseData } from "../../lib/config-types";
import { formatDate, initials } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { DoubleHappiness, GreekKey, SectionTitle, motionProps } from "../Ornaments";

type Status="idle"|"submitting"|"success"|"error";

/**
 * Wishes travel through Laravel's existing RSVP endpoint. The guest's own wish is shown
 * locally as received, never as already public: publication stays with the couple's moderation.
 */
export default function WishesSection({locale,mode,guest,deadline,submitResponse}:{locale:Locale;mode:Mode;guest:string;deadline:string;submitResponse:(data:ResponseData)=>Promise<void>}) {
  const t=getCopy(locale),lock=useRef(false);
  const [name,setName]=useState(guest),[message,setMessage]=useState(""),[attendance,setAttendance]=useState<"yes"|"no">("yes"),[guests,setGuests]=useState(1);
  const [status,setStatus]=useState<Status>("idle"),[feedback,setFeedback]=useState(""),[sent,setSent]=useState<{name:string;message:string}|null>(null);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(mode==="private"||lock.current||status==="success")return;
    const cleanName=name.trim(),cleanMessage=message.trim();
    if(!cleanName||cleanName.length>100||!cleanMessage||cleanMessage.length>500||!Number.isInteger(guests)||guests<1||guests>10){setStatus("error");setFeedback(t.invalid);return;}
    lock.current=true;setStatus("submitting");setFeedback("");
    try{
      if(mode==="catalog"){await Promise.resolve();setFeedback(t.demoSaved);}
      else{await submitResponse({name:cleanName,attendance,guests:attendance==="yes"?guests:1,message:cleanMessage});setFeedback(t.saved);}
      setSent({name:cleanName,message:cleanMessage});setStatus("success");
    }catch{setStatus("error");setFeedback(t.failed);}
    finally{lock.current=false;}
  }
  return <div className="eh-wishes">
    {/* Reference "Share Your Wishes": key band zoom-out 3000/1200, title fade-up 1200, form fields fade-up 1200 at 200/300/400, each wish fade-up 1200. */}
    <span className="eh-wishes-key" aria-hidden="true" {...motionProps({reveal:"zoom-out",duration:3000,delay:1200})}><GreekKey/></span>
    <SectionTitle title={t.wishTitle} lead={t.wishIntro} reveal="fade-up" duration={1200}/>
    {deadline&&<p className="eh-note">{t.deadline} <time dateTime={deadline}>{formatDate(`${deadline}T12:00:00+07:00`,locale)}</time></p>}
    {mode!=="public"&&<p className="eh-note">{mode==="catalog"?t.demoForm:t.privateForm}</p>}
    <form className="eh-form" {...motionProps({reveal:"fade-up",duration:1200,delay:200})} onSubmit={submit} aria-busy={status==="submitting"} noValidate>
      <fieldset disabled={status==="submitting"||status==="success"}>
        <div className="eh-field"><label htmlFor="eh-name">{t.name}</label><input id="eh-name" name="name" autoComplete="name" required maxLength={100} value={name} onChange={event=>setName(event.target.value)}/></div>
        <fieldset className="eh-choice"><legend>{t.attendance}</legend>
          {(["yes","no"] as const).map(value=><label key={value}><input type="radio" name="attendance" value={value} checked={attendance===value} onChange={()=>setAttendance(value)}/><span>{value==="yes"?t.yes:t.no}</span></label>)}
        </fieldset>
        {attendance==="yes"&&<div className="eh-field"><label htmlFor="eh-guests">{t.guests}</label><input id="eh-guests" name="guests" type="number" inputMode="numeric" min={1} max={10} step={1} value={guests} onChange={event=>setGuests(Number(event.target.value))}/></div>}
        <div className="eh-field"><label htmlFor="eh-message">{t.message}</label><textarea id="eh-message" name="message" required maxLength={500} rows={4} value={message} onChange={event=>setMessage(event.target.value)}/><small className="eh-count" aria-hidden="true">{message.length}/500</small></div>
        <button className="eh-button" type="submit" disabled={mode==="private"}>{status==="submitting"?t.sending:t.send}</button>
      </fieldset>
      <p className="eh-feedback" data-status={status} role={status==="error"?"alert":"status"} aria-live="polite">{feedback}</p>
    </form>
    {sent&&<ul className="eh-wish-list" aria-label={t.yourWish}><li className="eh-wish"><span className="eh-avatar" aria-hidden="true">{initials(sent.name)}</span><div><strong>{sent.name}</strong><p>{sent.message}</p><small>{mode==="public"?t.pending:t.demoSaved}</small></div></li></ul>}
    <DoubleHappiness className="eh-wishes-xi"/>
  </div>;
}
