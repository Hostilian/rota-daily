import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { checkFirst } from './checkFirst.ts';
import { demoProbes, demoWater } from './reportTemplates.ts';
import { gapPct, isOffPlan, seasonLeft, type WaterSystem } from './water.ts';

const system = (applied: number): WaterSystem => ({ id: 'S', name: 'System', note: '', seasonPlan: 1000, seasonApplied: 1100, weeks: [{ weekStart: '2027-06-21', plan: 200, applied }] });

test('water gap is a percentage of the plan and is flagged from 15%', () => {
  assert.equal(gapPct({ weekStart: '', plan: 200, applied: 150 }), -25);
  assert.equal(isOffPlan(system(170)), true);
  assert.equal(isOffPlan(system(172)), false);
  assert.equal(isOffPlan(system(230)), true);
  assert.equal(seasonLeft(system(200)), -100);
});

test('the list is silent probes, then water, then cover, largest first', () => {
  const items = checkFirst(seedState().blocks, demoWater.systems, demoProbes);
  assert.deepEqual(items.map(i => i.id), ['probe-B-03', 'water-S2', 'water-S3', 'cover-B-04']);
});

test('nothing to check gives an empty list', () => {
  assert.deepEqual(checkFirst([], [], []), []);
});
