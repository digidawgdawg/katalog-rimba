import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const runtime=createRequire(path.resolve('resources/js/build/package.json'));
const postcss=runtime('postcss');

for(const file of ['react-invitation.css','adat-opening.css','dayak-invitation.css']){
  test(`${file} exposes valid named container rules for phone-sized covers`,()=>{
    const sheet=postcss.parse(fs.readFileSync(path.resolve('public/assets',file),'utf8'));
    const containers=[];
    sheet.walkAtRules(rule=>{
      if(!rule.name.startsWith('container'))return;
      assert.equal(rule.name,'container',`The browser ignores the unknown @${rule.name} rule`);
      assert.match(rule.params,/^rimba-preview\s+\(/);
      containers.push(rule);
    });
    assert.ok(containers.length>0,'Cover breakpoints must respond to the phone screen, not the desktop window');
  });
}
