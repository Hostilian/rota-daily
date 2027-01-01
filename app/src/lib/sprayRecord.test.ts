import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { demoRecipes } from './reportTemplates.ts';
import { ALMOND_EPPO, intervals, recordCsv, recordRows } from './sprayRecord.ts';

const t08 = demoRecipes.find(r => r.code === 'T-08')!;
const products = seedState().products;

test('only plant protection products go in the record, with dose per hectare from the sheet', () => {
  const rows = recordRows({ code: 'T-08', date: '2027-06-30', used: {}, startTime: '06:30', bbch: '81' }, t08, products, 'Cerro (B-01)');
  assert.equal(rows.length, 1); // the fungicide; leaf feed and water conditioner are not plant protection products
  assert.equal(rows[0].dosePerHa, 2); // 2 L per 1000 L at 1000 L/ha
  assert.equal(rows[0].unit, 'L/ha');
  assert.equal(rows[0].crop, ALMOND_EPPO);
  assert.deepEqual(rows[0].missing, []);
});

test('an empty start hour or stage is named as missing, never filled in', () => {
  const rows = recordRows({ code: 'T-08', date: '2027-06-30', used: {} }, t08, products, 'Cerro (B-01)');
  assert.deepEqual(rows[0].missing, ['start hour', 'BBCH stage']);
});

test('leaf feed alone makes no record line', () => {
  const t07 = demoRecipes.find(r => r.code === 'T-07')!;
  assert.equal(recordRows({ code: 'T-07', date: '2027-06-29', used: {} }, t07, products, 'Moinho').length, 0);
});

test('the CSV has one header and quotes a cell with a comma', () => {
  const rows = recordRows({ code: 'T-08', date: '2027-06-30', used: {}, startTime: '06:30', bbch: '81' }, t08, products, 'Cerro, lower part');
  const lines = recordCsv(rows).split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].startsWith('date,start_time,product,authorisation_number'));
  assert.ok(lines[1].includes('"Cerro, lower part"'));
});

test('intervals come from the label; a missing one stays missing', () => {
  const use = { code: 'T-08', date: '2027-06-30', used: {}, startTime: '06:30' };
  const [g] = intervals(use, t08, products);
  assert.equal(g.noHarvestBefore, '2027-07-30');
  assert.ok(g.noEntryUntil);
  const noLabel = products.map(p => ({ ...p, reentryHours: null, preHarvestDays: null }));
  const [m] = intervals(use, t08, noLabel);
  assert.equal(m.noEntryUntil, null);
  assert.equal(m.noHarvestBefore, null);
});
