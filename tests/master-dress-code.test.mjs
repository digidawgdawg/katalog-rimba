import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const runtime=createRequire(new URL('../resources/js/build/package.json',import.meta.url));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const builder=fs.readFileSync(path.join(root,'resources/js/build/build-renderers.mjs'),'utf8');
const themes=[...builder.matchAll(/'([a-z][\w-]+)': \{ path: '([^']+)'/g)].map(([,key,source])=>({key,source:path.join(root,'resources/invitations/themes',source)}));

function loadSection(source){
    const modules=new Map();
    function load(file){
        if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
        if(modules.has(file))return modules.get(file).exports;
        const module={exports:{}};modules.set(file,module);
        const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
        function require(name){
            if(name==='rimba-react-jsx-runtime')return runtime('react/jsx-runtime');
            if(name==='react/jsx-runtime')return load(path.join(root,'resources/js/renderer/renderer-jsx-runtime.mjs'));
            if(!name.startsWith('.')&&!name.startsWith('@/'))return runtime(name);
            const base=name.startsWith('@/')?path.join(source,'src',name.slice(2)):path.resolve(path.dirname(file),name);
            const target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
            if(!target)throw Error('Missing '+name+' from '+file);
            return load(target);
        }
        vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/test'}}},{filename:file});
        return module.exports;
    }
    return load(path.join(source,'src/components/sections/DressCodeSection.tsx')).default;
}

for(const {key,source} of themes){
    if(!fs.existsSync(path.join(source,'src/components/sections/DressCodeSection.tsx')))continue;
    test(key+': dress colors are informational in both languages, including missing references',()=>{
        const Section=loadSection(source),sample=JSON.parse(fs.readFileSync(path.join(source,'invitation.config.json'),'utf8'));
        for(const locale of ['id','en']){
            const config=structuredClone(sample);config.locale=locale;
            config.dressCode.colors=[{name:'Sage reference',hex:'#AABBCC'},{name:'Unspecified reference',hex:''}];
            const html=renderToStaticMarkup(React.createElement(Section,{config,locale,dressCode:config.dressCode}));
            assert.match(html,/Sage reference/);
            assert.ok(!/<button|aria-pressed|role="button"|tabindex=|role="status"|Sentuh warna|Tap a colo|Choose (?:a|an) (?:dress code|attire|outfit) colo|Pilih warna untuk/.test(html),'Swatches and instructions must not promise interaction');
            assert.ok(!/>#AABBCC</i.test(html),'HEX codes are not exposed as copyable text');
        }
    });
}
