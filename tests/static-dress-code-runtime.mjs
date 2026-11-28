import {dressSwatchElement} from '../resources/invitations/_shared/lib/dress-code-display.mjs';

/** Exercise the integrated palette contract in legacy component-only render harnesses. */
export function staticDressCodeRuntime(React, original) {
    const display = {...original};
    for (const factory of ['jsx','jsxs']) {
        display[factory] = (type, props, key) => {
            const element = dressSwatchElement(type, props, React);
            return element.type === null ? null : original[factory](element.type, element.props, key);
        };
    }
    return display;
}
