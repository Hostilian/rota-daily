import assert from 'node:assert/strict';
import test from 'node:test';
import { farmLevel, needsAllValves, toBar } from './chamber.ts';
import { seasonWeek, suggest, weekWater } from './rainRoom.ts';
import { WEEKLY_NEED_MM } from './rainRoomTable.ts';

test('the season runs 26 weeks from 1 April', () => {
  assert.equal(seasonWeek('2027-03-31'), null);
  assert.equal(seasonWeek('2027-04-01'), 0);
  assert.equal(seasonWeek('2027-04-08'), 1);
  assert.equal(seasonWeek('2027-09-29'), 25);
  assert.equal(seasonWeek('2027-09-30'), null);
  assert.equal(WEEKLY_NEED_MM.length, 26);
});

test('the week gets the average need plus the soil shortfall, less 10 mm for rain, never below zero', () => {
  assert.equal(weekWater(40, 15), 45);
  assert.equal(weekWater(5, 2), 0);
});

test('no number without a soil reading from this week, on shallow soil, or out of season', () => {
  const table = Array(26).fill(30);
  assert.deepEqual(suggest('2027-01-05', { shortMm: 20, on: '2027-01-05', shallow: false }, table), { kind: 'out-of-season' });
  assert.deepEqual(suggest('2027-06-10', null, table), { kind: 'no-reading' });
  assert.deepEqual(suggest('2027-06-10', { shortMm: 20, on: '2027-06-03', shallow: false }, table), { kind: 'no-reading' });
  assert.deepEqual(suggest('2027-06-10', { shortMm: -3, on: '2027-06-10', shallow: false }, table), { kind: 'no-reading' });
  assert.deepEqual(suggest('2027-06-10', { shortMm: 20, on: '2027-06-10', shallow: true }, table), { kind: 'shallow' });
  assert.deepEqual(suggest('2027-06-10', { shortMm: 20, on: '2027-06-04', shallow: false }, table), { kind: 'water', mm: 40, m3PerHa: 400, averageMm: 30, shortMm: 20 });
});

test('a chamber reading is negative bar whichever sign is typed; past -14 bar the round asks for all 7 valves', () => {
  assert.equal(toBar('12'), -12);
  assert.equal(toBar('-12,5'), -12.5);
  assert.equal(toBar(''), null);
  assert.equal(toBar('abc'), null);
  assert.equal(farmLevel([-10, -11, -12]), -11);
  assert.equal(needsAllValves([-10, -11, -12]), false);
  assert.equal(needsAllValves([-10, -14, -12]), true);
});
