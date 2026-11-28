import type { Appearance } from '../../invitations/_shared/lib/useRimbaRenderer';

const COLORS: Record<string, string> = {
    bg: '--bg', surface: '--surface', surface2: '--surface-2', text: '--text', textMuted: '--text-muted', textDim: '--text-dim',
    gold: '--accent', goldLight: '--accent-soft', goldDim: '--leaf', border: '--border',
};
const WASH = ['--wash-1', '--wash-2', '--wash-3', '--wash-4', '--wash-5'];
export const APPEARANCE_VARIABLES = [...Object.values(COLORS), ...WASH, '--font-display'];
export function appearanceVariables(style: Appearance): Record<string, string> {
    const variables: Record<string, string> = {};
    for (const [key, property] of Object.entries(COLORS)) {
        const value = style.palette?.[key];
        if (value && /^#[0-9a-fA-F]{6}$/.test(value)) variables[property] = value;
    }
    if (variables['--bg'] && variables['--surface']) {
        for (const [index, property] of WASH.entries()) variables[property] = index % 2 ? variables['--surface'] : variables['--bg'];
    }
    if (!style.palette && style.accent && /^#[0-9a-fA-F]{6}$/.test(style.accent)) variables['--accent'] = style.accent;
    if (style.fontFamily && style.fontFamily.length < 180 && !/[;{}<>]/.test(style.fontFamily)) variables['--font-display'] = style.fontFamily;
    else if (style.font === 'modern') variables['--font-display'] = 'Mazzard, Arial, sans-serif';
    return variables;
}
