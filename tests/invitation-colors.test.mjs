import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
const window = {};
runInNewContext(await readFile(new URL('../public/assets/invitation-colors.js', import.meta.url), 'utf8'), {window, document:{getElementById:()=>null}});
const {colorValues,assetRole,toneMatrix,tintGradient} = window.RimbaInvitationColors;
const image = (src, alt='', className='', blocked=false) => ({tagName:'IMG',className,parentElement:null,getAttribute:name=>({src,alt,class:className})[name]??null,closest:()=>blocked?{}:null});

test('color configuration accepts only known hex values and remains dormant when switched off',()=>{
    assert.deepEqual({...colorValues({})}, {});
    assert.deepEqual({...colorValues({customColors:{floral:'#b8587b',frame:'url(https://bad.test)',unknown:'#112233',text:'#112233'}})}, {text:'#112233',floral:'#b8587b'});
    assert.equal(toneMatrix('red;display:none'),null);
});
test('decorative flowers and frames keep portraits, videos, QR codes and logos unchanged',()=>{
    assert.equal(assetRole(image('/assets/renderers/test/images/rose-bouquet.webp')),'floral');
    assert.equal(assetRole(image('/assets/renderers/test/images/gold-frame.svg')),'frame');
    assert.equal(assetRole(image('/assets/renderers/test/images/portrait-frame.webp')),'frame');
    for(const source of ['/invitations/12/media/0','/assets/rimba-mark.png','/assets/renderers/test/images/demo-bride.webp','/assets/renderers/test/images/qrcode.png']) assert.equal(assetRole(image(source)),null);
    assert.equal(assetRole(image('/photos/rose-bouquet.jpg','Foto pasangan')),null);
    assert.equal(assetRole(image('/assets/icon-flower.svg','','',true)),null);
});
test('the tint keeps alpha unchanged and maps midtone luminance to the chosen color',()=>{
    const values=toneMatrix('#b8587b').split(' ').map(Number);
    assert.equal(values.length,20);
    assert.deepEqual(values.slice(15),[0,0,0,1,0]);
    for(const [row,expected] of [[0,184/255],[1,88/255],[2,123/255]]){
        const offset=row*5;
        const result=(values[offset]+values[offset+1]+values[offset+2])*.5+values[offset+4];
        assert.ok(Math.abs(result-expected)<1e-8);
    }
});

test('opaque scene artwork, paper, curtains and the original Warm asset kit have color roles',()=>{
    for(const name of ['CoupleBg.webp','GalleryBg.webp','warm-portal-v2.webp','TeksturKertas.webp','garden-background.webp']) assert.equal(assetRole(image('/assets/renderers/warm-narrative/images/'+name)),'bg',name);
    assert.equal(assetRole(image('/assets/invitation-curtain-ivory.webp')),'surface');
    assert.equal(assetRole(image('/assets/SakuraDrapeTop.webp')),'surface');
    assert.equal(assetRole(image('/assets/SakuraTopL.webp')),'floral');
    assert.equal(assetRole(image('/assets/PhotoFramePortrait.webp')),'frame');
});
test('a bright background texture takes the chosen color while retaining its light and shadow detail',()=>{
    const values=toneMatrix('#3c6175','bg').split(' ').map(Number);
    for(const [row,expected] of [[0,60/255],[1,97/255],[2,117/255]]){
        const offset=row*5;
        const result=(values[offset]+values[offset+1]+values[offset+2])*.85+values[offset+4];
        assert.ok(Math.abs(result-expected)<1e-8);
    }
});
test('gradient scrims follow the background hue and keep their transparency stops',()=>{
    const value='radial-gradient(ellipse, rgba(250, 247, 242, 0.62) 0%, rgba(250, 247, 242, 0) 72%)';
    assert.equal(tintGradient(value,'#3c6175'),'radial-gradient(ellipse, rgba(60, 97, 117, 0.62) 0%, rgba(60, 97, 117, 0) 72%)');
    assert.equal(tintGradient('url("/images/paper.webp")','#3c6175'),'url("/images/paper.webp")');
    assert.equal(tintGradient(value,'url(unsafe)'),value);
});
test('a dress code section can recolor its scenery while its swatch reference stays original',()=>{
    const backdrop=image('/assets/DressCodeBg.webp');
    backdrop.closest=selector=>selector.includes('[class*="dresscode"]')?{}:null;
    assert.equal(assetRole(backdrop),'bg');
    const swatch=image('/assets/fabric-reference.webp');
    swatch.closest=selector=>selector.includes('[data-dress-swatch]')?{}:null;
    assert.equal(assetRole(swatch),null);
});
