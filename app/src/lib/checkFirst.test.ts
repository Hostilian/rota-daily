import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { checkFirst } from './checkFirst.ts';
import { demoDevices, demoHullSplit, demoRecipes, demoWater } from './reportTemplates.ts';
import { gapKey, lastWeek } from './water.ts';

const seed = seedState();
const check = (state: typeof seed) => checkFirst(state, demoWater.systems, demoDevices, demoHullSplit, demoRecipes, '2027-06-30');

test('the list is devices, then stock and faults, water, samples, services, crop stages and cover, largest first', () => {
  const items = check(seed);
  assert.deepEqual(items.map(i => i.id), ['silent-probe-3', 'battery-station', 'stock-T-08-pc', 'repair-r1', 'water-S2', 'water-S3', 'sample-s1', 'sample-s2', 'service-m1', 'split-Cerro', 'cover-B-04']);
});

test('a system leaves the list once somebody said why', () => {
  const s2 = demoWater.systems[1];
  const answers = { [gapKey(s2, lastWeek(s2))]: { reason: 'Pump or generator stopped', makeUp: true, authorId: 'wa', date: '2027-06-30' } };
  const ids = check({ ...seed, gapAnswers: answers }).map(i => i.id);
  assert.equal(ids.includes('water-S2'), false);
  assert.equal(ids.includes('water-S3'), true);
});

test('nothing to check gives an empty list', () => {
  assert.deepEqual(checkFirst({ ...seed, blocks: [], repairs: [], machines: [], samples: [] }, [], [], [], [], '2027-06-30'), []);
});
