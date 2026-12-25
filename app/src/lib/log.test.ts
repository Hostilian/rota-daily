import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { atTime, demoNow } from './dates.ts';
import { withLog } from './log.ts';

test('a tick writes one line for the owner, and undoing it writes none', () => {
  const state = { ...seedState(), me: 'wa' };
  const done = withLog(state, { type: 'task/toggle', id: 't4' });
  assert.equal(done.log.length, state.log.length + 1);
  assert.deepEqual(done.log[0].line, { key: 'Done: {task}, {place}', vars: { task: { key: 'Clean the filters', vars: undefined }, place: 'Ribeira' } });
  assert.equal(done.log[0].who, 'wa');
  assert.equal(withLog(done, { type: 'task/toggle', id: 't4' }).log.length, done.log.length);
});

test('switching the person is not an event, and a reset clears the added lines', () => {
  const state = seedState();
  assert.equal(withLog(state, { type: 'me/set', id: 'wb' }).log.length, state.log.length);
  const asked = withLog(state, { type: 'gap/ask', key: 'S3|2027-06-21', personId: 'wb' });
  assert.deepEqual(asked.log[0].line.vars, { name: 'Xavier', place: 'Moinho' });
  assert.equal(withLog(asked, { type: 'demo/reset' }).log.length, state.log.length);
});

test("the morning's entries are in the past, newest first", () => {
  const times = seedState().log.map(e => e.at);
  assert.deepEqual(times, [...times].sort().reverse());
  assert.ok(times[0] < demoNow().toISOString() && times[0] === atTime('13:50'));
});
