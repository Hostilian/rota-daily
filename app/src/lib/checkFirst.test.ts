import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { checkFirst } from './checkFirst.ts';
import { demoDevices, demoHullSplit, demoWater } from './reportTemplates.ts';
import { gapKey, lastWeek } from './water.ts';

const { blocks } = seedState();

test('the list is devices, then crop stages, then water, then cover, largest first', () => {
  const items = checkFirst(blocks, demoWater.systems, demoDevices, {}, demoHullSplit);
  assert.deepEqual(items.map(i => i.id), ['silent-probe-3', 'battery-station', 'split-Block-01', 'water-S2', 'water-S3', 'cover-B-04']);
});

test('a system leaves the list once somebody said why', () => {
  const s2 = demoWater.systems[1];
  const answers = { [gapKey(s2, lastWeek(s2))]: { reason: 'Pump or generator stopped', makeUp: true, authorId: 'wa', date: '2027-06-30' } };
  const ids = checkFirst(blocks, demoWater.systems, demoDevices, answers, demoHullSplit).map(i => i.id);
  assert.equal(ids.includes('water-S2'), false);
  assert.equal(ids.includes('water-S3'), true);
});

test('nothing to check gives an empty list', () => {
  assert.deepEqual(checkFirst([], [], [], {}, []), []);
});
