import { createRoot } from 'react-dom/client';
import RimbaInvitation from 'rimba-template';
import InteractionAudio from '../../invitations/_shared/components/InteractionAudio';
import { installOpeningBridge } from '../../invitations/_shared/lib/opening-bridge';
import '../../../public/assets/invitation-motion-policy.js';
import MasterMotionFrame from '../../invitations/_shared/components/MasterMotionFrame';
import {shouldApplyMasterMotion} from '../../invitations/_shared/lib/master-motion-policy.mjs';

declare const RIMBA_RENDERER_FONTS: string;
declare const RIMBA_TEMPLATE_ID: string;
declare const RIMBA_ENABLE_OPENING: boolean;
if (RIMBA_ENABLE_OPENING) installOpeningBridge(RIMBA_TEMPLATE_ID);
const invitation=<><InteractionAudio/><RimbaInvitation /></>;
createRoot(document.getElementById('rimba-renderer-root')!).render(shouldApplyMasterMotion(RIMBA_TEMPLATE_ID)?<MasterMotionFrame templateId={RIMBA_TEMPLATE_ID}>{invitation}</MasterMotionFrame>:invitation);

if (RIMBA_RENDERER_FONTS) {
    const fonts = document.createElement('link');
    fonts.rel = 'stylesheet';
    fonts.href = RIMBA_RENDERER_FONTS;
    document.head.append(fonts);
}
