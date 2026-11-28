import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import InvitationExperience from '@/components/shared/InvitationExperience';
import type { InvitationConfig } from '@/lib/config-types';
import { useRimbaRenderer } from '../../invitations/_shared/lib/useRimbaRenderer';
import { APPEARANCE_VARIABLES, appearanceVariables } from './floral-appearance';
import SourceAssetNotice from './source-asset-notice';

declare const RIMBA_TEMPLATE_ID: string;

export default function FloralTemplate() {
    const { settings, submitResponse } = useRimbaRenderer<InvitationConfig>(RIMBA_TEMPLATE_ID);
    const style = settings?.style;
    useEffect(() => {
        const root = document.documentElement;
        for (const property of APPEARANCE_VARIABLES) root.style.removeProperty(property);
        for (const [property, value] of Object.entries(appearanceVariables(style ?? {}))) root.style.setProperty(property, value);
        root.dataset.rimbaAnimation = style?.animation === true ? 'on' : style?.animation === false ? 'off' : 'user';
        return () => {
            for (const property of APPEARANCE_VARIABLES) root.style.removeProperty(property);
            delete root.dataset.rimbaAnimation;
        };
    }, [style]);
    if (!settings) return <main style={{ minHeight: '100svh', display: 'grid', placeContent: 'center', color: 'var(--text)' }}><p>Menyiapkan undangan…</p><small>Buka preview melalui katalog Rimba.</small></main>;
    return <MotionConfig reducedMotion={style?.animation === true ? 'never' : style?.animation === false ? 'always' : 'user'}>
        <InvitationExperience config={settings.config} initiallyOpen={settings.mode === 'private'} videoUrl={settings.videoUrl} submitResponse={settings.mode === 'public' ? submitResponse : undefined} integrated />
        <SourceAssetNotice />
    </MotionConfig>;
}
