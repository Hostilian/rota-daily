import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { reducer } from '../reducer.ts';
import { demoLabReports } from './reportTemplates.ts';
import { DEPTHS, isUndecided, isUnsent, level, total, truckloads } from './samples.ts';

const reading = { name: 'Boron', unit: 'mg/kg', low: 0.5, high: 1, values: [] };

test('a value is read against the range of its own lab report', () => {
  assert.equal(level(reading, { value: 0.4 }), 'low');
  assert.equal(level(reading, { value: 0.5 }), 'normal');
  assert.equal(level(reading, { value: 1.1 }), 'high');
});

test('"below the limit" is low only when the limit itself is not above the range', () => {
  assert.equal(level(reading, { value: 0.2, below: true }), 'low');
  assert.equal(level(reading, { value: 0.8, below: true }), 'not clear');
});

test('the total follows the hectares, and a part load is still a truck', () => {
  assert.equal(total(4, 30), 120);
  assert.equal(truckloads(120), 5);
  assert.equal(truckloads(101), 5);
});

test('bags wait from the third day, and a decision closes the results', () => {
  const { samples } = seedState();
  assert.deepEqual(samples.filter(s => isUnsent(s, '2027-06-30')).map(s => s.place), ['Ribeira']);
  assert.deepEqual(samples.filter(isUndecided).map(s => s.place), ['Cerro']);
  const next = reducer(seedState(), { type: 'sample/decide', id: 's1', decision: 'Compost', work: null });
  assert.equal(next.samples.some(isUndecided), false);
});

test('bag numbers are used once, with one bag per depth and one lab value per bag', () => {
  const { samples } = seedState();
  const bags = samples.flatMap(s => s.bags);
  assert.equal(new Set(bags).size, bags.length);
  for (const s of samples) {
    assert.equal(s.bags.length, Math.max(1, DEPTHS[s.kind].length));
    for (const r of demoLabReports[s.id]) assert.equal(r.values.length, s.bags.length);
  }
});
