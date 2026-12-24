import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { reducer } from '../reducer.ts';
import type { State } from '../types.ts';
import { demoDevices, demoHullSplit, demoRecipes, demoWater } from './reportTemplates.ts';
import { lineText, reportText, weeklySections, type Translate } from './weeklyReport.ts';
import { isStuck } from './works.ts';

const t: Translate = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars?.[k]));
const sections = (state: State) => weeklySections(state, demoWater.systems, demoDevices, demoHullSplit, demoRecipes, '2027-06-24', '2027-06-30');
const lines = (state: State, title: string) => sections(state).find(s => s.title === title)!.lines.map(l => lineText(l, t));

test('the water section says when nobody knows the reason, and carries the answer once given', () => {
  const state = seedState();
  assert.ok(lines(state, 'Water last week').includes('System 2: 249 of 320 m³/ha (-22%). Reason not known yet'));
  const answered = reducer(state, { type: 'gap/answer', key: 'S2|2027-06-21', answer: { reason: 'Pump or generator stopped', makeUp: true, authorId: 'wa', date: '2027-06-30' } });
  assert.ok(lines(answered, 'Water last week').includes('System 2: 249 of 320 m³/ha (-22%). Pump or generator stopped. The missing water will be made up'));
});

test('a job without progress for two weeks is a concern until it moves', () => {
  const state = seedState();
  const fence = 'Repair the fence at Block 04: no progress for 14 days or more';
  assert.ok(lines(state, 'Main concerns').includes(fence));
  const moved = reducer(state, { type: 'work/progress', id: 'k3', pct: 50, date: '2027-06-30' });
  assert.equal(lines(moved, 'Main concerns').includes(fence), false);
  assert.ok(lines(moved, 'Started (% done)').includes('Repair the fence at Block 04: 50% (Contractor A)'));
});

test('a finished job is never stuck and moves to Completed', () => {
  const state = reducer(seedState(), { type: 'work/progress', id: 'k3', pct: 100, date: '2027-06-30' });
  assert.equal(isStuck(state.works.find(w => w.id === 'k3')!, '2027-08-30'), false);
  assert.ok(lines(state, 'Completed').includes('Repair the fence at Block 04'));
});

test('an evening update reaches the report, and an empty section says so', () => {
  const state = reducer({ ...seedState(), absences: [] }, { type: 'evening/add', update: { id: 'x', authorId: 'coord', date: '2027-06-30', text: 'Pump fixed\n\nFilter ordered' } });
  const text = reportText('Heading', sections(state), t);
  assert.match(text, /^Heading\n\nWater last week\n- System 1/);
  assert.match(text, /- Pump fixed\n- Filter ordered/);
  assert.match(text, /Absences and events\n- Nothing this week$/);
});

test('sprays, repairs and missing products write their own lines', () => {
  const state = seedState();
  assert.deepEqual(lines(state, 'Sprays'), ['T-07, Block 03: 20 ha done', 'T-07: Product B (leaf feed) used +19% against the sheet']);
  assert.ok(lines(state, 'Machines and repairs').includes('System 1: Broken field cable replaced. Fixed, invoice missing'));
  assert.ok(lines(state, 'Items needed').includes('3 kg of Product C (water conditioner) for spray T-08'));
});
