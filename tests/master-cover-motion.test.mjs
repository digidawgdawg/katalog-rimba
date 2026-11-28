import test from 'node:test';
import assert from 'node:assert/strict';
import {mountMasterCoverMotion} from '../resources/invitations/_shared/lib/master-cover-motion.mjs';

test('a cover with its own motion keeps complete names and never mounts a second entrance controller',()=>{
 const cover={dataset:{coverMotion:'authored'},querySelectorAll(){throw new Error('Names must remain complete instead of splitting into letters');}};
 const doc={querySelector:()=>cover,getElementById:()=>({textContent:JSON.stringify({config:{templateId:'swan-reverie-scroll'}})})};
 const cleanup=mountMasterCoverMotion(doc,{});
 assert.equal(typeof cleanup,'function');
 assert.doesNotThrow(cleanup);
});
