const facades = new WeakMap();
const pseudoRules = [
    ['.dot-divider,.pm-ampersand,.ml-ampersand',['::before','::after']],
    ['.ik-chapter-label,.ml-section:not(.ml-cover),.warm-story-chapters>li:not(:last-child)',['::after']],
    ['.lv-itinerary li',['::after']],
    ['.al-rule,.al-cover-divider,.sb-story-chapter:not(:last-child),.jr-timeline',['::before']],
];
const nativeRules = 'hr,[data-motion-rule],[data-sr-reveal="rule"],[data-elegant-motion="line"],[class*="-rule"],[class*="-divider"],[class*="-connector"],[class*="-line"]';
const excluded = 'svg,button,a,input,select,textarea,dialog,[role="button"],[data-master-failure],.bv-agenda-connector,.vv-agenda-connector,.vs-program-branch,.pa-program-branch,.ps-program-branch,.sp-agenda-branch';
const number = value => /^-?[\d.]+px$/.test(value ?? '') ? parseFloat(value) : NaN;
const thin = (width,height) => Math.min(width,height) <= 3 && Math.max(width,height) >= 6;

function pseudoBox(style, box, pseudo) {
    const top=number(style.top),bottom=number(style.bottom),left=number(style.left),right=number(style.right);
    const width=number(style.width)||box.width,height=number(style.height)||(Number.isFinite(top)&&Number.isFinite(bottom)?box.height-top-bottom:box.height);
    const y=style.position==='absolute' ? Number.isFinite(top)?box.top+top:Number.isFinite(bottom)?box.bottom-bottom-height:box.top : box.top+(box.height-height)/2;
    const x=style.position==='absolute' ? Number.isFinite(left)?box.left+left:Number.isFinite(right)?box.right-right-width:box.left : pseudo==='::after'?box.right-width:box.left;
    return {top:y,bottom:y+height,left:x,right:x+width,width,height,x,y};
}

function pseudoAsset(element,pseudo,style) {
    if (!facades.has(element)) facades.set(element,new Map());
    const entries=facades.get(element);
    if (entries.has(pseudo)) {entries.get(pseudo).pseudoStyle=style;return entries.get(pseudo);}
    const prefix='masterRule'+(pseudo==='::before'?'Before':'After');
    const property=key=>typeof key==='string'&&key.startsWith('master')?prefix+(key==='masterEntrance'?'':key.slice(6)):null;
    const asset={
        tagName:'RIMBA-LINE',sourceElement:element,parentElement:element,pseudoStyle:style,
        dataset:new Proxy({}, {
            get:(_,key)=>property(key)?element.dataset[property(key)]:undefined,
            set:(_,key,value)=>{if(property(key))element.dataset[property(key)]=value;return true;},
            deleteProperty:(_,key)=>{if(property(key))delete element.dataset[property(key)];return true;},
        }),
        closest:selector=>element.closest(selector),
        getAttribute(name){if(name==='data-motion-rule-axis')return number(this.pseudoStyle.width)<=3?'y':'x';return name==='data-motion-rule'?'':element.getAttribute(name);},
        hasAttribute:name=>name==='data-motion-rule',
        getBoundingClientRect(box=element.getBoundingClientRect()){return pseudoBox(this.pseudoStyle,box,pseudo);},
        animate(frames,options){
            const animation=element.animate(frames,{...options,pseudoElement:pseudo});
            if(animation.effect?.pseudoElement!==pseudo){animation.cancel();throw new Error('Pseudo-element motion is unavailable.');}
            return animation;
        },
    };
    entries.set(pseudo,asset);
    return asset;
}

/** Discover decorative rules once per refresh; never inspect all DOM or pseudo styles per scroll. */
export function prepareRuleAssets(root,host) {
    const assets=new Set();
    const addNative=element=>{
        if(element.closest(excluded)||element.textContent?.trim()||element.children?.length)return;
        const box=element.getBoundingClientRect();
        const style=host.getComputedStyle(element);
        const width=Number.isFinite(number(style.width))?number(style.width):box.width;
        const height=Number.isFinite(number(style.height))?number(style.height):box.height;
        if(style.display==='none'||!thin(width,height))return;
        element.setAttribute('data-motion-rule','');
        element.setAttribute('data-motion-rule-axis',width<=3?'y':'x');
        assets.add(element);
    };
    root.querySelectorAll(nativeRules).forEach(element=>{
        if(element.children?.length){for(const child of element.children)if(['I','SPAN'].includes(child.tagName))addNative(child);}
        else addNative(element);
    });
    for(const [selector,pseudos] of pseudoRules)root.querySelectorAll(selector).forEach(element=>{
        if(element.closest(excluded))return;
        const box=element.getBoundingClientRect();
        if(box.width<=0||box.height<=0)return;
        for(const pseudo of pseudos){
            const computed=host.getComputedStyle(element,pseudo);
            const style=Object.fromEntries(['content','display','position','width','height','top','bottom','left','right'].map(key=>[key,computed[key]]));
            if(!style?.content||['none','normal'].includes(style.content)||style.display==='none')continue;
            const bounds=pseudoBox(style,box,pseudo);
            if(bounds.width>0&&bounds.height>0&&thin(bounds.width,bounds.height))assets.add(pseudoAsset(element,pseudo,style));
        }
    });
    return [...assets];
}
