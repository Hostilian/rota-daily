import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { reducer } from '../reducer.ts';
import { fillUp, hoursLeft, isRepairOpen, isServiceLate, isServiceSoon, isUnbooked } from './machines.ts';

test('filling up moves the hour meter, so the next service comes closer by itself', () => {
  const state = seedState();
  const m = state.machines.find(x => x.id === 'm3')!;
  assert.equal(isServiceSoon(m), false);
  const fill = { id: 'x', machineId: 'm3', litres: 100, hours: 980, date: '2027-06-30', perHour: fillUp(m, 100, 980) };
  assert.equal(fill.perHour, 2);
  const after = reducer(state, { type: 'machine/fill', fill }).machines.find(x => x.id === 'm3')!;
  assert.equal(hoursLeft(after), 20);
  assert.equal(isServiceSoon(after), true);
  assert.throws(() => fillUp(m, 60, m.hours - 1));
});

test('a service done starts the count again', () => {
  const state = seedState();
  const late = state.machines.find(isServiceLate)!;
  const after = reducer(state, { type: 'machine/serviced', id: late.id }).machines.find(x => x.id === late.id)!;
  assert.equal(hoursLeft(after), late.serviceEvery);
});

test('a repair stays open until the invoice is in', () => {
  let state = seedState();
  assert.equal(isUnbooked(state.repairs.find(r => r.id === 'r1')!, '2027-06-30'), true);
  for (const open of [true, true, false]) {
    state = reducer(state, { type: 'repair/next', id: 'r1' });
    assert.equal(isRepairOpen(state.repairs.find(r => r.id === 'r1')!), open);
  }
});
