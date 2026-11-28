import type { Locale } from "../lib/config-types";
import { getCopy } from "../lib/i18n";

export default function InvitationSettings({locale,setLocale,demo,palette,font,onPalette,onFont}:{locale:Locale;setLocale:(locale:Locale)=>void;demo:boolean;palette:string;font:string;onPalette:(palette:string)=>void;onFont:(font:string)=>void}){
  const t=getCopy(locale);
  return <footer className="ca-settings">
    <div className="ca-language" role="group" aria-label={t.language}>{(["id","en"] as const).map(value=><button type="button" lang={value} key={value} aria-pressed={locale===value} onClick={()=>setLocale(value)}>{value==="id"?"Indonesia":"English"}</button>)}</div>
    {demo&&<details className="ca-preview-options"><summary>{t.appearance}</summary><div className="ca-preview-fields"><label htmlFor="ca-preview-palette">{t.palette}</label><select id="ca-preview-palette" value={palette} onChange={event=>onPalette(event.target.value)}><option value="original">{t.defaultStyle}</option><option value="sage">{t.sage}</option><option value="stone">Stone</option></select><label htmlFor="ca-preview-font">{t.font}</label><select id="ca-preview-font" value={font} onChange={event=>onFont(event.target.value)}><option value="original">Celeste serif</option><option value="Georgia, serif">Georgia</option><option value="'Palatino Linotype', Georgia, serif">Palatino</option></select></div></details>}
  </footer>;
}
