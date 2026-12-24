import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gapPct, isOffPlan, isUnexplained, seasonLeft, weeksOffPlan, type WaterSystem } from './water.ts';

const system = (...applied: number[]): WaterSystem => ({
  id: 'S', name: 'System', seasonPlan: 1000, seasonApplied: 1100, nitrogen: { plan: 100, applied: 90 },
  weeks: applied.map((a, i) => ({ weekStart: `2027-06-0${i + 1}`, plan: 200, applied: a })),
});

test('water gap is a percentage of the plan and is flagged from 15%', () => {
  assert.equal(gapPct({ weekStart: '', plan: 200, applied: 150 }), -25);
  assert.equal(isOffPlan(system(170)), true);
  assert.equal(isOffPlan(system(172)), false);
  assert.equal(isOffPlan(system(230)), true);
  assert.equal(seasonLeft(system(200)), -100);
});

test('weeks off plan are counted back from the last week', () => {
  assert.equal(weeksOffPlan(system(150, 200, 150, 150)), 2);
  assert.equal(weeksOffPlan(system(150, 200)), 0);
  assert.equal(weeksOffPlan(system(150, 150)), 2);
});

test('an answer for an older week does not explain the last one', () => {
  const answer = { reason: 'Leak or broken pipe', makeUp: false, authorId: 'wa', date: '2027-06-03' };
  assert.equal(isUnexplained(system(150, 150), { 'S|2027-06-01': answer }), true);
  assert.equal(isUnexplained(system(150, 150), { 'S|2027-06-02': answer }), false);
  assert.equal(isUnexplained(system(200), {}), false);
});
