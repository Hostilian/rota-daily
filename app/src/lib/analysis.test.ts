import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { coverChange, isChanging, coverColour } from './analysis.ts';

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
