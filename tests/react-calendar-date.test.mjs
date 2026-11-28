import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const source = readFileSync(new URL('../resources/invitations/themes/adat/warm-narrative/src/lib/calendar-date.ts', import.meta.url), 'utf8');
const { calendarDate } = await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
test('converts Laravel ISO dates into UTC Google Calendar dates', () => {
    assert.equal(calendarDate('2027-06-20T09:00:00+07:00'), '20270620T020000Z');
});
test('preserves compact dates in the original demo', () => {
    assert.equal(calendarDate('20260321T020000Z'), '20260321T020000Z');
});
test('empty or invalid dates cannot create an invalid calendar event', () => {
    assert.equal(calendarDate(''), '');
    assert.equal(calendarDate('invalid'), '');
});
