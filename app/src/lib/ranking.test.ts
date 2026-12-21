import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isStale, rankZones } from './ranking.ts';

test('six zones split into thirds, lowest values first', () => {
  const bands = rankZones([
    { id: 'a', value: 0.6 }, { id: 'b', value: 0.1 }, { id: 'c', value: 0.4 },
    { id: 'd', value: 0.2 }, { id: 'e', value: 0.5 }, { id: 'f', value: 0.3 },
  ]);
  assert.deepEqual(bands, { b: 'lower', d: 'lower', f: 'middle', c: 'middle', e: 'higher', a: 'higher' });
});

test('a zone with no value is nodata and does not count in the ranking', () => {
  const bands = rankZones([{ id: 'a', value: 0.1 }, { id: 'b', value: null }, { id: 'c', value: 0.9 }, { id: 'd', value: 0.5 }]);
  assert.equal(bands.b, 'nodata');
  assert.equal(bands.a, 'lower');
  assert.equal(bands.d, 'middle');
  assert.equal(bands.c, 'higher');
});

test('an image older than 14 days is stale', () => {
  assert.equal(isStale('2026-12-01', '2026-12-15'), false);
  assert.equal(isStale('2026-12-01', '2026-12-16'), true);
});
