import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { DEMO_DAY } from './dates.ts';
import { isMeterPossible } from './machines.ts';
import { demoDevices, demoHullSplit, demoRecipes, demoWater } from './reportTemplates.ts';
import { session } from './undo.ts';
import { lineText, taskLine, weeklySections } from './weeklyReport.ts';

test('a double tap on a repair can be taken back step by step', () => {
  const start = { state: seedState(), before: [] };
  const twice = session(session(start, { type: 'repair/next', id: 'r1' }), { type: 'repair/next', id: 'r1' });
  const stage = (s: typeof twice) => s.state.repairs.find(r => r.id === 'r1')!.stage;
  assert.equal(stage(twice), 2);
  const once = session(twice, { type: 'undo' });
  assert.equal(stage(once), 1);
  assert.deepEqual(session(once, { type: 'undo' }).state, start.state);
  assert.equal(session(twice, { type: 'me/set', id: 'wa' }).before.length, 0);
});

test('a meter cannot run faster than the clock', () => {
  const { machines, fills } = seedState();
  const tractor = machines.find(m => m.id === 'm2')!; // 1640 hours, filled yesterday
  assert.equal(isMeterPossible(tractor, fills, DEMO_DAY, 1650), true);
  assert.equal(isMeterPossible(tractor, fills, DEMO_DAY, 1640), false);
  assert.equal(isMeterPossible(tractor, fills, DEMO_DAY, 16500), false);
});

test('an urgent alert given to somebody becomes a task and stays in the weekly report', () => {
  const state = seedState();
  const alert = state.alerts.find(a => a.level === 'urgent' && !a.acknowledged)!;
  const task = { id: 'x', text: alert.text, ownerId: 'wb', blockId: null, date: DEMO_DAY, done: false, photoIds: [] };
  const next = session({ state, before: [] }, { type: 'alert/ack', id: alert.id, task }).state;
  assert.ok(next.tasks.some(t => t.id === 'x'));
  const report = weeklySections(next, demoWater.systems, demoDevices, demoHullSplit, demoRecipes, '2027-06-24', DEMO_DAY);
  assert.ok(report.find(s => s.title === 'Main concerns')!.lines.some(l => l.key === alert.text));
});

test('a task the app worded is translated piece by piece', () => {
  const task = { id: 'x', text: '{block}: {what}', vars: { block: 'Moinho', what: { key: '{device} silent', vars: { device: 'Soil probe' } } }, ownerId: 'wb', blockId: null, date: DEMO_DAY, done: false, photoIds: [] };
  const pt: Record<string, string> = { '{device} silent': '{device}: sem dados', 'Soil probe': 'Sonda de solo' };
  const t = (key: string, vars: Record<string, string | number> = {}) => (pt[key] ?? key).replace(/\{(\w+)\}/g, (_, n) => String(vars[n]));
  assert.equal(lineText(taskLine(task), t), 'Moinho: Sonda de solo: sem dados');
});
