import { useState, type FormEvent, type ReactNode } from "react";

function DemoRSVP(){
  const [saved,setSaved]=useState(false);
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setSaved(true);}
  return <div className="rimba-demo-rsvp"><p>Simulasi RSVP. Respons tidak dikirim atau disimpan.</p><form onSubmit={submit}><label>Nama Anda<input name="name" autoComplete="name" required maxLength={100}/></label><label>Kehadiran<select name="attendance"><option value="yes">Dengan senang hati</option><option value="no">Maaf, berhalangan</option></select></label><label>Jumlah tamu<input name="guests" type="number" min={1} max={10} defaultValue={1} required/></label><label>Ucapan & doa<textarea name="message" rows={4} maxLength={1000}/></label><button type="submit">Coba konfirmasi</button><p role="status">{saved?"Simulasi berhasil. Respons Anda tidak disimpan ke server.":""}</p></form></div>;
}

/** Legacy themes keep their surrounding artwork and their real public RSVP handler. */
export default function DemoOrLiveRSVP({demo,children}:{demo:boolean;children:ReactNode}){return demo?<DemoRSVP/>:children;}
