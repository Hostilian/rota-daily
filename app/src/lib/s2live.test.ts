import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addReading, blockReading, inside, lastClear, parseScenes, toUtm, windowFor, type Grid } from './s2live.ts';

const item = (id: string, datetime: string, extra: Record<string, unknown> = {}, band: Record<string, number> = { scale: 0.0001, offset: -0.1 }) => ({
  id, properties: { datetime, 'proj:epsg': 32629, 'eo:cloud_cover': 3, 's2:processing_baseline': '05.13', ...extra },
  assets: { red: { href: 'r', 'raster:bands': [band] }, nir: { href: 'n' }, scl: { href: 's' } },
});

test('images are newest first, and the offset is not applied twice', () => {
  const s = parseScenes({ features: [item('a', '2026-12-24T11:30:00Z', { 'earthsearch:boa_offset_applied': true }), item('b', '2026-12-29T11:30:00Z', { 'earthsearch:boa_offset_applied': false })] });
  assert.deepEqual(s.map(x => x.id), ['b', 'a']);
  assert.equal(s[0].offset, -0.1);
  assert.equal(s[1].offset, 0);
  assert.equal(s[0].date, '2026-12-29');
});

test('an image missing a band or its projection is left out', () => {
  const broken = item('c', '2026-12-29T11:30:00Z');
  delete (broken.assets as Record<string, unknown>).scl;
  const noProj = item('d', '2026-12-29T11:30:00Z', { 'proj:epsg': undefined });
  assert.equal(parseScenes({ features: [broken, noProj] }).length, 0);
  assert.equal(parseScenes(null).length, 0);
});

test('outlines go to UTM metres and the pixel window covers them', () => {
  const [[x, y]] = toUtm(32629, [[38.64, -7.70]]);
  assert.ok(x > 600_000 && x < 620_000 && y > 4_270_000 && y < 4_285_000, `${x} ${y}`);
  const square: [number, number][] = [[100, 100], [140, 100], [140, 140], [100, 140]];
  assert.equal(inside([120, 120], square), true);
  assert.equal(inside([150, 120], square), false);
  assert.deepEqual(windowFor(square, [0, 200], 10), [9, 5, 15, 11]);
});

// A made-up 4 x 4 image, 10 m pixels, top-left at (0, 40): the left half vegetation, the right half bare soil.
const grid = (values: number[], res = 10): Grid => ({ x0: 0, y0: 40, res, width: 40 / res, height: 40 / res, values });
const all: [number, number][] = [[0, 0], [40, 0], [40, 40], [0, 40]];
const red = grid([500, 500, 2000, 2000, 500, 500, 2000, 2000, 500, 500, 2000, 2000, 500, 500, 2000, 2000]);
const nir = grid([3500, 3500, 2500, 2500, 3500, 3500, 2500, 2500, 3500, 3500, 2500, 2500, 3500, 3500, 2500, 2500]);

test('a clear block gives NDVI and the green share', () => {
  const scl = grid([4, 5, 4, 5], 20);
  const r = blockReading(all, red, nir, scl, 0.0001, 0, { id: 'x', date: '2026-12-29' });
  assert.equal(r.clear, 1);
  assert.equal(r.green, 50); // NDVI 0.75 on the left, 0.11 on the right
  assert.equal(r.ndvi, Math.round(((0.75 + 500 / 4500) / 2) * 1000) / 1000);
});

test('a block mostly under cloud gets no number, not a guess', () => {
  const scl = grid([9, 9, 8, 4], 20); // three of four 20 m pixels are cloud
  const r = blockReading(all, red, nir, scl, 0.0001, 0, { id: 'x', date: '2026-12-29' });
  assert.equal(r.clear, 0.25);
  assert.equal(r.ndvi, null);
  assert.equal(r.green, null);
});

test('readings are kept newest first, once per image, at most ten', () => {
  let h = [] as ReturnType<typeof addReading>;
  for (let d = 1; d <= 12; d++) h = addReading(h, { scene: `s${d}`, date: `2026-12-${String(d).padStart(2, '0')}`, clear: 1, ndvi: d % 2 ? 0.5 : null, green: d % 2 ? 60 : null });
  h = addReading(h, { scene: 's12', date: '2026-12-12', clear: 1, ndvi: 0.6, green: 70 });
  assert.equal(h.length, 10);
  assert.equal(h[0].scene, 's12');
  assert.equal(h[0].green, 70);
  assert.equal(lastClear(h)[1].scene, 's11');
});
