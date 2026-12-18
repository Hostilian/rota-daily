import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { nextWeekday, proposalsFromTranscript } from './voice.ts';

test('nextWeekday returns the same day when it already matches', () => {
  assert.equal(nextWeekday('2026-12-18', 5), '2026-12-18'); // 18 Dec 2026 is a Friday
  assert.equal(nextWeekday('2026-12-18', 1), '2026-12-21');
});

test('transcript sentences become proposals with block, worker and due date', () => {
  const s = seedState();
  const out = proposalsFromTranscript(
    'Check the pump at Block 02 tomorrow. Set a goal to finish the spray log by Friday. Worker B sends photos of the drip line.',
    '2026-12-18',
    s.people,
    s.blocks,
    () => Math.random().toString(36).slice(2),
  );
  assert.equal(out.length, 3);
  assert.equal(out[0].kind, 'task');
  assert.equal(out[0].blockId, 'B-02');
  assert.equal(out[0].due, '2026-12-19');
  assert.equal(out[1].kind, 'goal');
  assert.equal(out[1].due, '2026-12-18');
  assert.equal(out[2].ownerId, 'wb');
  assert.ok(out.every(p => p.status === 'pending'));
});
