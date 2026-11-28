import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { appearanceVariables, calendarUrl, visibleConfig, countdown, formatDate, instagramUrl, safeUrl } from '../resources/invitations/themes/minimalist/minimalis-burgundy/src/lib/presentation.mjs';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root, 'resources/invitations/themes/minimalist/minimalis-burgundy');
const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));
const ts = runtime('typescript'), React = runtime('react');
const { renderToStaticMarkup } = runtime('react-dom/server');
const example = () => JSON.parse(fs.readFileSync(path.join(source, 'invitation.config.json'), 'utf8'));

function modules(overrides = {}, globals = {}) {
  const cache = new Map();
  function load(file) {
    if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
    if (cache.has(file)) return cache.get(file).exports;
    const module = { exports: {} }; cache.set(file, module);
    const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file.replace(/\.mjs$/, '.ts'), compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } });
    function require(name) {
      if (name in overrides) return overrides[name];
      if (name.startsWith('.')) {
        const base = path.resolve(path.dirname(file), name);
        const target = [base, base + '.ts', base + '.tsx', base + '.mjs', base + '.json'].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
        if (!target) throw Error('Missing module: ' + name);
        return load(target);
      }
      return runtime(name);
    }
    vm.runInNewContext(result.outputText, { module, exports: module.exports, require, URL, URLSearchParams, Intl, console, process: { env: { RIMBA_BUNDLED_RENDERER: '1' } }, ...globals }, { filename: file });
    return module.exports;
  }
  return { load, component: file => load(path.join(source, 'src', file)).default };
}
function find(tree, match) {
  if (!tree || typeof tree !== 'object') return null;
  if (match(tree)) return tree;
  return React.Children.toArray(tree.props?.children).map(child => find(child, match)).find(Boolean);
}

test('cinematic background uses only authorized customer video and falls back to their photograph',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  config.gallery=[{src:'/photos/our-day.webp',alt:'Our day'}];
  let html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Tamu',videoUrl:'/films/our-day.mp4',submitResponse:async()=>{}}));
  assert.match(html,/data-cinematic-backdrop/);assert.match(html,/src="\/films\/our-day.mp4"/);
  assert.match(html,/muted=""/);assert.match(html,/loop=""/);assert.match(html,/poster="\/photos\/our-day.webp"/);
  assert.doesNotMatch(html,/rose-backdrop.webp/);
  config.entitlements.video=false;
  html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Tamu',videoUrl:'/films/our-day.mp4',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/src="\/films\/our-day.mp4"/);
  assert.match(html,/src="\/photos\/our-day.webp"/);
  html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Tamu',videoUrl:'javascript:bad',submitResponse:async()=>{}}));
  assert.doesNotMatch(html,/javascript:/);
});

test('cinematic background motion follows decorative package rights without affecting native video controls',()=>{
  let effect,mutate,plays=0,pauses=0;
  const root={dataset:{rimbaOpening:'bypass',rimbaDecorations:'off'}};
  const node={play(){plays++;return Promise.resolve();},pause(){pauses++;}};
  const document={documentElement:root,hidden:false,addEventListener(){},removeEventListener(){}};
  const media={matches:false,addEventListener(){},removeEventListener(){}};
  const Backdrop=modules({react:{...React,useRef:value=>({current:value===null?node:value}),useEffect:fn=>effect=fn}},{document,matchMedia:()=>media,navigator:{},MutationObserver:class{constructor(callback){mutate=callback;}observe(){}disconnect(){}}}).component('components/CinematicBackdrop.tsx');
  Backdrop({src:'/films/customer.mp4',poster:'/photos/customer.webp'});const cleanup=effect();
  assert.equal(plays,0);assert.ok(pauses>0);
  root.dataset.rimbaDecorations='on';mutate();assert.equal(plays,1);
  root.dataset.rimbaDecorations='off';mutate();assert.ok(pauses>1);cleanup();
});

test('the editorial invitation has one page title and keeps itinerary groups distinct',()=>{
  const Render=modules().component('components/RenderSection.tsx'),config=example();
  const html=['cover','hero','greeting','couple','countdown','akad','resepsi','lovestory','extras','closing'].map(id=>renderToStaticMarkup(React.createElement(Render,{id,config,locale:'id',mode:'public',guest:'Tamu',submitResponse:async()=>{}}))).join('');
  assert.equal((html.match(/<h1[ >]/g)??[]).length,1);
  assert.match(html,/mb-rundown-group/);
  assert.match(html,/Akad nikah/);assert.match(html,/Resepsi/);
});

test('Burgundy loops its supplied backdrop without replacing the separate story film or authorized customer footage',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  for(const mode of ['catalog','private','public']){
    const html=renderToStaticMarkup(React.createElement(Master,{config,mode,guest:'Tamu',videoUrl:mode==='catalog'?config.demoVideo:null,submitResponse:async()=>{}}));
    assert.match(html,/src="\/video\/couple-film.mp4"/);
    assert.match(html,/<video[^>]*src="\/video\/couple-film.mp4"[^>]*muted=""[^>]*loop=""[^>]*plays[Ii]nline=""/);
    assert.doesNotMatch(html,/data-background-toggle/);
  }
  const customer=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Tamu',videoUrl:'/customers/our-film.mp4',submitResponse:async()=>{}}));
  assert.match(customer,/src="\/customers\/our-film.mp4"/);assert.doesNotMatch(customer,/src="\/video\/couple-film.mp4"/);
  config.entitlements.video=false;
  const limited=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Tamu',submitResponse:async()=>{}}));
  assert.doesNotMatch(limited,/couple-film.mp4|data-background-toggle/);
  assert.equal(config.demoVideo,'/assets/renderers/minimalis-burgundy/video/paper-memories.webm');
  const film=fs.readFileSync(path.join(source,'public/video/couple-film.mp4'));
  assert.equal(film.length,871828);
  assert.equal(createHash('sha256').update(film).digest('hex'),'817b36619cdafe75b78c5c115598c0035d2677776317f4e34405179bf0788ef2');
});

test('closing uses the Linen Vow silhouette logo while retaining editable closing text and share action',()=>{
  const Closing=modules().component('components/sections/ClosingSection.tsx'),config=example();
  config.closing.text='Terima kasih dari keluarga kami.'; config.shareUrl='https://example.test/our-day';
  for(const locale of ['id','en']){
    const html=renderToStaticMarkup(React.createElement(Closing,{config,locale,mode:'public'}));
    assert.match(html,/<footer class="mb-brand-footer"/);
    assert.doesNotMatch(html,/Dibuat oleh|Created by/);assert.match(html,/aria-label="Rimba Digital"/);
    const Logo=modules().load(path.resolve('resources/invitations/_shared/components/RimbaLogo.tsx')).default;
    const footer=html.match(/<footer\b[^>]*aria-label="Rimba Digital"[^>]*>(.*?)<\/footer>/s)?.[1];
    assert.equal(footer,renderToStaticMarkup(React.createElement(Logo)));
    assert.match(html,/Terima kasih dari keluarga kami/);
    assert.match(html,locale==='id'?/Bagikan undangan/:/Share invitation/);
    assert.doesNotMatch(html,/Dibuat dengan Rimba|Made with Rimba/);
  }
  assert.deepEqual(fs.readFileSync(path.join(source,'public/icon.png')),fs.readFileSync(path.resolve('resources/invitations/themes/minimalist/noir-vow/public/icon.png')));
});

test('dresscode preserves long customer labels, all colors and translated avoid instructions without CSS URLs',()=>{
  const DressCode=modules().component('components/sections/DressCodeSection.tsx'),config=example();
  config.dressCode={theme:'Burgundy <keluarga>',description:'Kenakan busana & warna pilihan.',colors:Array.from({length:9},(_,i)=>({name:'Warna pilihan '+i,hex:i===8?'url(https://tracker.invalid/pixel)':'#abc'})),avoid:['Neon <terang>','Motif ramai']};
  for(const locale of ['id','en']){
    const html=renderToStaticMarkup(React.createElement(DressCode,{config,locale}));
    assert.match(html,/Burgundy &lt;keluarga&gt;/);assert.match(html,/busana &amp; warna pilihan/);
    for(const color of config.dressCode.colors)assert.ok(html.includes(color.name));
    assert.match(html,/Neon &lt;terang&gt;/);
    assert.match(html,locale==='en'?/Please avoid/:/Mohon hindari/);
    assert.match(html,locale==='en'?/Color unavailable/:/Warna belum tersedia/);
    assert.doesNotMatch(html,/tracker\.invalid|>\s*#abc\s*<|data-mb-state="pending"/);
  }
});

test('empty optional dresscode fields do not create empty swatch or avoid panels',()=>{
  const DressCode=modules().component('components/sections/DressCodeSection.tsx'),config=example();
  config.dressCode={theme:' ',description:' ',colors:[{name:' ',hex:''}],avoid:[' ','']};
  const html=renderToStaticMarkup(React.createElement(DressCode,{config,locale:'en'}));
  assert.match(html,/>Dress code<\/h2>/);assert.doesNotMatch(html,/class="mb-swatches"|class="mb-dresscode-avoid"|class="mb-dresscode-description"/);
});

test('each enabled Burgundy section has a visual entrance while forms and the video player remain available',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Tamu',videoUrl:config.demoVideo,submitResponse:async()=>{}}));
  const sections=[...html.matchAll(/<section\b[^>]*class="[^"]*master-slide[^"]*"[^>]*>/g)];
  assert.ok(sections.length>=14);
  sections.forEach((section,index)=>assert.match(html.slice(section.index,sections[index+1]?.index??html.length),/data-mb-reveal=/));
  const form=html.match(/<form\b[^>]*>[\s\S]*?<\/form>/)?.[0];assert.ok(form);assert.doesNotMatch(form,/data-mb-reveal|data-mb-state/);
  assert.match(html,/<video[^>]*controls=""/);assert.doesNotMatch(html,/<video[^>]*data-mb-reveal/);
  assert.doesNotMatch(html,/data-mb-state="pending"/);
});

test('the cinematic cover keeps the saved cover photograph as its poster',()=>{
  const Master=modules().component('components/MasterInvitation.tsx'),config=example();
  config.sectionPhotos={cover:[{src:'/photos/chosen-cover.webp',alt:'Pilihan sampul'}]};
  const html=renderToStaticMarkup(React.createElement(Master,{config,mode:'public',guest:'Tamu',videoUrl:'/films/couple.mp4',submitResponse:async()=>{}}));
  assert.match(html,/poster="\/photos\/chosen-cover.webp"/);
});

test('the standalone catalog cover keeps a visible photograph without loading a movie',()=>{
  const Cover=modules().component('components/sections/CoverSection.tsx'),config=example();
  const html=renderToStaticMarkup(React.createElement(Cover,{couple:config.couple,weddingDate:config.weddingDate,master:true}));
  assert.match(html,/data-cinematic-backdrop/);assert.match(html,/demo-couple.webp/);
  assert.doesNotMatch(html,/<video|<audio|<script/);
});

test('the silent backdrop respects motion preferences and yields to the main film and hidden tab',()=>{
  for(const reduced of [false,true]) {
    const actions=[],effects=[],listeners=new Map();let hidden=false;
    const node={play:async()=>{actions.push('play');},pause:()=>actions.push('pause')};
    const media={matches:reduced,addEventListener(){},removeEventListener(){}};
    const fakeReact={...React,useRef:initial=>({current:initial===null?node:initial}),useEffect:fn=>effects.push(fn)};
    const document={get hidden(){return hidden;},addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)};
    const Backdrop=modules({react:fakeReact},{document,navigator:{connection:{saveData:false}},matchMedia:()=>media}).component('components/CinematicBackdrop.tsx');
    Backdrop({src:'/films/couple.mp4',poster:'/photos/couple.webp'});
    const cleanup=effects[0]();assert.equal(actions[0],reduced?'pause':'play');
    listeners.get('invitation-video-play')();assert.equal(actions.at(-1),'pause');
    listeners.get('invitation-video-stop')();assert.equal(actions.at(-1),reduced?'pause':'play');
    hidden=true;listeners.get('visibilitychange')();assert.equal(actions.at(-1),'pause');
    cleanup();assert.equal(listeners.size,0);
  }
});

test('background footage waits for the invitation cover to open before requesting playback',()=>{
  const effects=[],actions=[],listeners=new Map();let changed;
  const root={dataset:{rimbaOpening:'closed'}},node={play:async()=>{actions.push('play');},pause:()=>actions.push('pause')};
  const fakeReact={...React,useRef:initial=>({current:initial===null?node:initial}),useEffect:fn=>effects.push(fn)};
  const document={hidden:false,documentElement:root,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)};
  const Backdrop=modules({react:fakeReact},{document,navigator:{},matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),MutationObserver:class{constructor(fn){changed=fn;}observe(){}disconnect(){}}}).component('components/CinematicBackdrop.tsx');
  Backdrop({src:'/films/couple.mp4'});const cleanup=effects[0]();assert.deepEqual(actions,['pause']);
  root.dataset.rimbaOpening='open';changed();assert.equal(actions.at(-1),'play');
  cleanup();assert.equal(listeners.size,0);
});

test('all sections render edited personal content in ID/EN without borrowed demo portraits or empty sources', () => {
  const {component}=modules(), Render=component('components/RenderSection.tsx');
  const config=example();config.greeting.text='Salam yang ditulis pelanggan.';config.closing.text='Pesan penutup pelanggan.';
  config.couple.bride.name='<script>alert(1)</script>';config.couple.bride.photo='';config.couple.groom.photo='';config.gallery=[];
  config.loveStory=[{chapter:'Kisah milik kami',year:'',description:'Pertemuan kami.',image:''}];config.giftShipping={recipient:'Penerima pelanggan',address:'Alamat pelanggan',notes:''};
  for(const locale of ['id','en']){
    const manifest=JSON.parse(fs.readFileSync(path.join(source,'template.manifest.json')));
    const html=manifest.slides.map(slide=>renderToStaticMarkup(React.createElement(Render,{id:slide.id,config,locale,mode:'private',guest:'Tamu Terhormat',videoUrl:'/invitations/1/media/0',submitResponse:async()=>{}}))).join('');
    for(const text of ['Salam yang ditulis pelanggan.','Pesan penutup pelanggan.','Kisah milik kami','Alamat pelanggan','Tamu Terhormat','/invitations/1/media/0'])assert.ok(html.includes(text),text);
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.doesNotMatch(html,/<script|src=""|demo-couple\.webp|demo-rings\.webp/);
  }
});

test('new theme independently guards premium sections and shipping without truncating authorized media',()=>{
  const config=example();config.entitlements={...config.entitlements,story:false,customStyle:false,shipping:false,video:false};config.bankAccounts=[];
  const visible=visibleConfig(config);
  for(const id of ['lovestory','resepsi','dresscode','extras','gift'])assert.equal(visible.sections.enabled[id],false,id);
  assert.equal(config.sections.enabled.lovestory,true,'The incoming server data is not mutated');
  config.gallery=Array.from({length:35},(_,i)=>({src:'/photos/'+i,alt:'Photo '+i}));
  assert.equal(visibleConfig(config).gallery.length,35);
});

test('catalog RSVP completes a clearly marked local simulation and never calls the production adapter',async()=>{
  const changes=[],values=['Tamu','yes',2,'Selamat!','idle',''];let index=0,calls=0;
  const fakeReact={...React,useRef:()=>({current:false}),useState:()=>{const key=index++;return[values[key],value=>changes.push([key,value])];}};
  const RSVP=modules({react:fakeReact}).component('components/sections/RSVPSection.tsx');
  const tree=RSVP({locale:'id',mode:'catalog',guest:'Tamu',submitResponse:async()=>{calls++;}});
  await find(tree,node=>node.type==='form').props.onSubmit({preventDefault(){}});
  assert.equal(calls,0);assert.ok(changes.some(([key,value])=>key===5&&value.includes('tidak dikirim ke server')));
  assert.ok(changes.some(([key,value])=>key===4&&value==='saved'));
});

test('public RSVP waits for Laravel acknowledgement, handles failure and prevents double submission',async()=>{
  for(const fail of [false,true]){
    const changes=[],values=['Tamu','yes',2,'Selamat!','idle',''];let index=0,finish,calls=0;
    const fakeReact={...React,useRef:()=>({current:false}),useState:()=>{const key=index++;return[values[key],value=>changes.push([key,value])];}};
    const RSVP=modules({react:fakeReact}).component('components/sections/RSVPSection.tsx');
    const tree=RSVP({locale:'en',mode:'public',guest:'Tamu',submitResponse:data=>{calls++;assert.equal(data.guests,2);return new Promise((resolve,reject)=>{finish=()=>fail?reject(Error('Offline')):resolve();});}});
    const form=find(tree,node=>node.type==='form');const pending=form.props.onSubmit({preventDefault(){}});
    await form.props.onSubmit({preventDefault(){}});assert.equal(calls,1);assert.equal(changes.some(([key,value])=>key===4&&value==='saved'),false);
    finish();await pending;assert.equal(changes.some(([key,value])=>key===4&&value==='saved'),!fail);assert.equal(changes.some(([key,value])=>key===4&&value==='error'),fail);
  }
});

test('private preview cannot submit responses even when bypassing the disabled button',async()=>{
  let calls=0;const fakeReact={...React,useRef:()=>({current:false}),useState:initial=>[initial,()=>{}]};
  const RSVP=modules({react:fakeReact}).component('components/sections/RSVPSection.tsx');
  const tree=RSVP({locale:'id',mode:'private',guest:'Tamu',submitResponse:async()=>{calls++;}});
  await find(tree,node=>node.type==='form').props.onSubmit({preventDefault(){}});assert.equal(calls,0);
});

test('gallery exposes all 35 photos in a contact sheet with optional enlargement',()=>{
  const photos=Array.from({length:35},(_,i)=>({src:'/photos/'+i,alt:'Photo '+i}));
  const Gallery=modules().component('components/sections/GallerySection.tsx');
  const html=renderToStaticMarkup(React.createElement(Gallery,{photos,locale:'en'}));
  assert.equal((html.match(/data-minimalist-thumb=/g)??[]).length,35);assert.ok(html.includes('/photos/34'));
  assert.equal((html.match(/data-minimalist-feature=/g)??[]).length,1);
  assert.ok(html.includes('Show photo 35'));assert.ok(html.includes('data-gallery-dialog'));
  assert.doesNotMatch(html,/mb-gallery-main|mb-polaroid-stage/);
});

test('dress-code swatches use customer colors and respond to selection',()=>{
  const selections=[];const fakeReact={...React,useState:()=>['',value=>selections.push(value)]};
  const DressCode=modules({react:fakeReact}).component('components/sections/DressCodeSection.tsx');
  const tree=DressCode({config:example(),locale:'en'});
  const button=find(tree,node=>node.type==='button'&&node.props['aria-pressed']===false);button.props.onClick();
  assert.deepEqual(selections,['#51142F']);
});

test('default configuration validates and malformed permissions or shipping are rejected at the bridge boundary',()=>{
  const {load}=modules();const {isInvitationConfig}=load(path.join(source,'src/lib/validate-config.ts'));
  assert.equal(isInvitationConfig(example()),true);
  assert.equal(isInvitationConfig({...example(),entitlements:{customStyle:true}}),false);
  assert.equal(isInvitationConfig({...example(),giftShipping:{address:42}}),false);
  assert.equal(isInvitationConfig({...example(),templateId:'noir-vow'}),false);
});

test('invitation scrolls without an internal navbar or the three floating preview controls while audio remains available',()=>{
  const Master=modules().component('components/MasterInvitation.tsx');
  const config=example();
  config.entitlements.video=true;
  config.locale='en';
  for(const mode of ['catalog','private','public']){
    const html=renderToStaticMarkup(React.createElement(Master,{config,mode,guest:'Guest',videoUrl:'/films/ours.mp4',submitResponse:async()=>{}}));
    assert.doesNotMatch(html,/<header|<nav|mb-toolbar|mb-demo-bar/);
    assert.match(html,/data-continuous-sections/);
    assert.doesNotMatch(html,/mb-media-tools|mb-vinyl|data-background-toggle|mb-preview-tools|mb-demo-palette|mb-demo-font/);
    assert.match(html,/<audio[^>]+loop=""/);
    assert.match(html,/lang="en"/);
  }
});

test('appearance controls are absent and saved customer styling still requires customStyle permission',()=>{
  const Master=modules().component('components/MasterInvitation.tsx');
  const config=example(),props={config,guest:'Tamu',submitResponse:async()=>{},style:{palette:{bg:'#010203'},fontFamily:'Georgia, serif'}};
  let html=renderToStaticMarkup(React.createElement(Master,{...props,mode:'catalog'}));assert.doesNotMatch(html,/mb-preview-tools|--bg:#010203/);
  html=renderToStaticMarkup(React.createElement(Master,{...props,mode:'private'}));assert.ok(html.includes('--bg:#010203'));assert.doesNotMatch(html,/mb-preview-tools/);
  config.entitlements.customStyle=false;html=renderToStaticMarkup(React.createElement(Master,{...props,mode:'public'}));assert.doesNotMatch(html,/--bg:#010203|mb-preview-tools/);
});

test('original demo audio is real PCM and the local WebM contains decodable VP8 keyframes',async()=>{
  const wav=fs.readFileSync(path.join(source,'public/audio/ivory-waltz.wav'));
  assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.toString('ascii',8,12),'WAVE');assert.equal(wav.readUInt32LE(24),16000);assert.equal(wav.readUInt32LE(40),wav.length-44);
  const data=fs.readFileSync(path.join(source,'public/video/paper-memories.webm'));assert.equal(data.subarray(0,4).toString('hex'),'1a45dfa3');assert.ok(data.includes(Buffer.from('V_VP8')));
  function variable(offset,keep){let length=1;while(!(data[offset]&(1<<(8-length))))length++;let value=keep?data[offset]:data[offset]&((1<<(8-length))-1);for(let i=1;i<length;i++)value=value*256+data[offset+i];return{value,length};}
  const frames=[];function walk(start,end){for(let offset=start;offset<end;){const id=variable(offset,true),size=variable(offset+id.length,false),body=offset+id.length+size.length,stop=body+size.value;assert.ok(stop<=end);if([0x18538067,0x1f43b675].includes(id.value))walk(body,stop);if(id.value===0xa3)frames.push(data.subarray(body,stop));offset=stop;}}
  walk(0,data.length);assert.equal(frames.length,24);
  const sharp=runtime('sharp');for(const frame of [frames[0],frames.at(-1)]){const vp8=frame.subarray(4),header=Buffer.alloc(20);header.write('RIFF');header.writeUInt32LE(12+vp8.length+(vp8.length%2),4);header.write('WEBPVP8 ',8);header.writeUInt32LE(vp8.length,16);const meta=await sharp(Buffer.concat([header,vp8,...(vp8.length%2?[Buffer.from([0])]:[])])).metadata();assert.equal(meta.width,480);assert.equal(meta.height,600);}
});

test('music waits for an opening gesture and pauses for video or a hidden tab',async()=>{
  const listeners=new Map(),cleanups=[],effects=[],actions=[];let hidden=false;
  const audio={play:async()=>{actions.push('play');},pause:()=>actions.push('pause')};
  const fakeReact={...React,useRef:()=>({current:audio}),useState:initial=>[initial,()=>{}],useEffect:fn=>effects.push(fn)};
  const document={get hidden(){return hidden;},addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)};
  const Music=modules({react:fakeReact},{document}).component('components/MusicPlayer.tsx');
  Music({src:'/audio/demo.wav',locale:'en'});cleanups.push(effects.pop()());assert.deepEqual(actions,[]);
  await listeners.get('invitation-open')();assert.deepEqual(actions,['play']);
  listeners.get('invitation-video-play')();hidden=true;listeners.get('visibilitychange')();assert.deepEqual(actions,['play','pause','pause']);
  cleanups[0]();assert.equal(listeners.size,0);
});

