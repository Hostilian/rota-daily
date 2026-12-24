import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { coverChange, isChanging, coverColour, buildFridayReport } from './analysis.ts';
import { demoWater } from './reportTemplates.ts';
import { isoDayOffset, isoToday } from './dates.ts';

test('cover change is the last snapshot minus the one before', () => {
  const block = seedState().blocks.find(b => b.id === 'B-04')!;
  assert.equal(coverChange(block), -23);
  assert.equal(isChanging(block), true);
});

test('a small move is not flagged as changing', () => {
  const block = seedState().blocks.find(b => b.id === 'B-01')!;
  assert.equal(coverChange(block), -2);
  assert.equal(isChanging(block), false);
});

test('missing satellite cover is grey, not green', () => {
  assert.equal(coverColour(null), '#9e9e9e');
  assert.equal(coverColour(65), '#2e7d32');
});

test('Friday report lists the week\'s evening updates', () => {
  const state = { ...seedState(), eveningUpdates: [{ id: 'e1', authorId: 'coord', date: isoToday(), text: 'Pump fixed' }] };
  const report = buildFridayReport(state, demoWater.systems, isoDayOffset(isoToday(), -6), isoToday(), (s, vars) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars?.[k])));
  assert.match(report, /System 2: 249 of 320 m³\/ha \(-22%\)/);
  assert.match(report, /Evening updates from the coordinator\n- \d{4}-\d{2}-\d{2}: Pump fixed/);
});
