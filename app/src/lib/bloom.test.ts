import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstReached, splitMoment, weeksInFlowerTogether } from './bloom.ts';
import { demoBloom } from './reportTemplates.ts';

const [one, two, three] = demoBloom.blocks;
const split = (...pct: number[]) => splitMoment({ block: 'B', rounds: pct.map((splitPct, i) => ({ date: `2027-06-0${i + 1}`, splitPct })) });

test('a stage is reached on the first visit when most trees of a variety are there or past it', () => {
  assert.equal(firstReached(one, 'C', demoBloom.weekStarts), '2027-01-25');
  assert.equal(firstReached(three, 'D', demoBloom.weekStarts), '2027-02-08');
  assert.equal(firstReached(three, 'H', demoBloom.weekStarts), null);
});

test('varieties flower together only in weeks when each has enough open flowers', () => {
  assert.deepEqual(weeksInFlowerTogether(one, demoBloom.weekStarts), ['2027-02-08', '2027-02-15']);
  assert.deepEqual(weeksInFlowerTogether(two, demoBloom.weekStarts), ['2027-02-15']);
});

test('a hull split moment is said once, in the round when it arrives', () => {
  assert.equal(split(0, 0), null);
  assert.equal(split(0, 1), 'started');
  assert.equal(split(1, 30), null);
  assert.equal(split(80, 100), 'finished');
  assert.equal(split(100, 100), null);
});
