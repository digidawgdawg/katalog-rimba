import {useState,type CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {safeUrl} from '../../lib/presentation.mjs';
import {Heading} from '../Stationery';
import Photo from '../Photo';

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const [selected,setSelected]=useState(''),t=getCopy(locale),en=locale==='en';
  const colors=config.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex)),chosen=colors.find(color=>color.hex===selected);
  const references=(config.sectionPhotos?.dresscode??[]).filter(photo=>safeUrl(photo.src,true));
  return <div className="mm-sheet mm-dresscode"><Heading>{t.dresscode}</Heading>
    <div className="mm-attire-card">
      <div className="mm-attire-summary" data-mm-reveal="type"><p className="mm-attire-label">{en?'Guest attire':'Panduan busana tamu'}</p>{config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}{config.dressCode.description&&<p className="mm-attire-description">{config.dressCode.description}</p>}</div>
      {colors.length>0&&<>
        <div className="mm-attire-palette" role="group" aria-label={en?'Choose an outfit color':'Pilih warna busana'} style={{'--mm-attire-columns':Math.min(colors.length,5)} as CSSProperties}>
          {colors.map(color=><button type="button" key={color.hex+color.name} aria-pressed={selected===color.hex} onClick={()=>setSelected(color.hex)}>
            <span className="mm-attire-fabric" style={{backgroundColor:color.hex}} aria-hidden="true"><span className="mm-attire-check"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m5 10 3 3 7-7"/></svg></span></span>
            <span className="mm-attire-color-name">{color.name}</span>
          </button>)}
        </div>
        <p className="mm-attire-selection" role="status" aria-live="polite">{chosen?`${en?'Selected color':'Warna dipilih'}: ${chosen.name}`:en?'Tap a color for your outfit inspiration.':'Sentuh warna untuk inspirasi busana Anda.'}</p>
      </>}
      {config.dressCode.avoid.length>0&&<div className="mm-attire-avoid"><strong>{t.avoid}</strong><p>{config.dressCode.avoid.join(', ')}</p></div>}
      {references.length>0&&<div className="mm-attire-references"><h3>{en?'Outfit references':'Referensi busana'}</h3><div>{references.map((photo,index)=><figure key={photo.src+index}><Photo src={photo.src} alt={photo.alt||(en?'Outfit reference':'Referensi busana')}/></figure>)}</div></div>}
    </div>
  </div>;
}
