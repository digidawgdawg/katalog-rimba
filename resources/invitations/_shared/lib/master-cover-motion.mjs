import {mountMasterMotion} from './master-motion.mjs';
import {shouldApplyMasterMotion} from './master-motion-policy.mjs';

/** The native cover and its renderer use the same asset timing without sharing their opening state. */
export function mountMasterCoverMotion(doc = document, host = window) {
    const cover = doc.querySelector('[data-react-opening]');
    const configuration = doc.getElementById('rimba-renderer-config');
    if (!cover || !configuration) return () => {};
    // An authored opening owns its text and scenery as one sequence.
    if (cover.dataset.coverMotion === 'authored') return () => {};
    let settings;
    try {settings = JSON.parse(configuration.textContent);} catch {return () => {};}
    const templateId = settings.config?.templateId;
    if (!shouldApplyMasterMotion(templateId)) return () => {};
    cover.dataset.masterContract = templateId;
    cover.dataset.masterCover = 'true';
    const controller = mountMasterMotion(cover, {templateId, opening:true, readPolicy:() => ({animation:settings.style?.animation})}, host);
    const cleanup = event => {
        if (event?.persisted) return;
        controller.destroy();
        delete cover.dataset.masterContract;
        delete cover.dataset.masterCover;
        host.removeEventListener('pagehide', cleanup);
    };
    host.addEventListener('pagehide', cleanup);
    return cleanup;
}
