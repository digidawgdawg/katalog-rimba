import {jsx as renderJsx, jsxs as renderJsxs, Fragment} from 'rimba-react-jsx-runtime';
import {cloneElement, isValidElement, createElement, useId} from 'react';
import {dressSwatchElement} from '../../invitations/_shared/lib/dress-code-display.mjs';
import {ornamentalSvgProps,ruleHostProps} from '../../invitations/_shared/lib/ornament-lines.mjs';
import {editableHostProps} from '../../invitations/_shared/lib/editable-copy.mjs';

const helpers = {jsx:renderJsx, cloneElement, isValidElement, createElement};
function OrnamentalSvg(props) {return createElement('svg', ornamentalSvgProps(props, useId(), helpers));}
const decorate = (type, props) => {
    const element = dressSwatchElement(type, editableHostProps(type, props), helpers);
    return {type:element.type === 'svg' ? OrnamentalSvg : element.type, props:typeof element.type === 'string' ? ruleHostProps(element.props, helpers) : element.props};
};
export const jsx = (type, props, key) => {const element=decorate(type,props);return element.type === null ? null : renderJsx(element.type, element.props, key);};
export const jsxs = (type, props, key) => {const element=decorate(type,props);return element.type === null ? null : renderJsxs(element.type, element.props, key);};
export {Fragment};
