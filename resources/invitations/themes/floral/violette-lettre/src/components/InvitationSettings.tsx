import type { Locale } from "../lib/config-types";
import { getCopy } from "../lib/i18n";

export default function InvitationSettings({locale,setLocale,demo,palette,font,onPalette,onFont}:{locale:Locale;setLocale:(locale:Locale)=>void;demo:boolean;palette:string;font:string;onPalette:(palette:string)=>void;onFont:(font:string)=>void}){
  const t=getCopy(locale);
  return <footer className="vl-settings">
    <div className="vl-language" role="group" aria-label={t.language}>{(["id","en"] as const).map(value=><button type="button" lang={value} key={value} aria-pressed={locale===value} onClick={()=>setLocale(value)}>{value==="id"?"Indonesia":"English"}</button>)}</div>
    {demo&&<details className="vl-preview-options"><summary>{t.appearance}</summary><div className="vl-preview-fields"><label htmlFor="vl-preview-palette">{t.palette}</label><select id="vl-preview-palette" value={palette} onChange={event=>onPalette(event.target.value)}><option value="original">{t.defaultStyle}</option><option value="sage">{t.sage}</option><option value="stone">Stone</option></select><label htmlFor="vl-preview-font">{t.font}</label><select id="vl-preview-font" value={font} onChange={event=>onFont(event.target.value)}><option value="original">Violette script</option><option value="Georgia, serif">Georgia</option><option value="'Palatino Linotype', Georgia, serif">Palatino</option></select></div></details>}
  </footer>;
}
