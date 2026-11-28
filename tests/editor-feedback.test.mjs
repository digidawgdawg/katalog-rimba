import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../public/assets/rimba.js', import.meta.url), 'utf8');

test('both success and failure notifications disappear after five seconds', () => {
    const timers = [];
    const notifications = ['status', 'alert'].map(role => ({role, dataset:{autoDismiss:'5000'}, removed:false, remove() {this.removed = true;}}));
    runInNewContext(source, {
        document:{
            querySelector:() => null,
            querySelectorAll:selector => selector === '[data-notification][data-auto-dismiss]' ? notifications : [],
            documentElement:{dataset:{restoreLanguage:'false'}}, addEventListener() {},
        },
        window:{addEventListener() {}, matchMedia:() => ({matches:false, addEventListener() {}}), setTimeout:(callback, delay) => timers.push({callback, delay})},
    });
    assert.equal(timers.length, 2);
    assert.ok(notifications.every(notification => !notification.removed));
    for (const timer of timers) {assert.equal(timer.delay, 5000); timer.callback();}
    assert.ok(notifications.every(notification => notification.removed));
});
