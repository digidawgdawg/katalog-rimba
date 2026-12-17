import type {InvitationConfig,Locale} from '../../lib/config-types';
import RimbaLogo from '../../../../../../_shared/components/RimbaLogo';
import {HeartLine,FramedPhoto,Ribbon} from '../Ornaments';
export default function ClosingSection({config,locale}:{config:InvitationConfig;locale:Locale}){
 return <div className="cr-section-inner cr-closing"><Ribbon/><h2>{config.closing.heading||(locale==='id'?'Dengan segenap cinta':'With all our love')}</h2><p>{config.closing.text}</p>{config.gallery[0]?.src&&<FramedPhoto src={config.gallery[0].src} alt={config.couple.bride.name+' & '+config.couple.groom.name}/>}<HeartLine/><h3>{config.couple.bride.name}<em>&amp;</em>{config.couple.groom.name}</h3>{config.closing.source&&<p>{config.closing.source}</p>}<footer className="cr-brand-footer"><RimbaLogo size={38}/></footer></div>;
}
