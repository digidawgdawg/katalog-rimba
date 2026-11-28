import Image from "next/image";
import Stardust from "@/components/shared/Stardust";
import SceneBackground from "@/components/shared/SceneBackground";
import RoyalCrest from "@/components/shared/RoyalCrest";
import RoyalWorld from "@/components/shared/RoyalWorld";
import {hideBrokenImage} from "@/lib/image-fallback";
import type {InvitationConfig} from "@/lib/config-types";
export default function ClosingSection({couple,closing}:{couple:InvitationConfig["couple"];closing?:InvitationConfig["closing"]}){
 return <section id="closing" className="snap-section flow-section twilight-royal-scene twilight-royal-closing"><SceneBackground scrim={.56} edgeFade/><Stardust count={18}/><div className="twilight-closing-world" aria-hidden="true"><RoyalWorld/></div><div className="twilight-royal-content twilight-closing-letter"><div className="twilight-closing-crest" data-twilight-reveal="heading"><RoyalCrest/></div><p className="twilight-closing-salutation" data-twilight-reveal="copy">{closing?.heading||"Terima Kasih"}</p><h2 className="twilight-closing-names" data-twilight-reveal="heading"><span>{couple.groom.name}</span><em>&amp;</em><span>{couple.bride.name}</span></h2><p className="twilight-closing-message" data-twilight-reveal="copy" data-twilight-step="1">{closing?.text||"Merupakan kebahagiaan bagi kami untuk merayakan hari ini bersama Anda dan keluarga."}</p>{(closing?.source||couple.hashtag)&&<p className="twilight-closing-signature" data-twilight-reveal="copy" data-twilight-step="2">{closing?.source||couple.hashtag}</p>}</div><footer className="closing-brand-footer" aria-label="Rimba Digital"><Image src="/icon.png" alt="Rimba Digital" width={34} height={34} loading="lazy" onError={hideBrokenImage}/></footer></section>;
}
