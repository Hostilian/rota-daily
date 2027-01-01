import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { DEMO_DAY, isoDayOffset } from './dates.ts';
import { daySummary, isEmptyDay, leftFromEarlier, weekOf } from './days.ts';
import type { Task } from '../types';

const task = (id: string, date: string, done: boolean, ownerId = 'wa'): Task => ({ id, text: id, ownerId, blockId: null, date, done, photoIds: [] });

test('an unticked task from an earlier day stays on the list, oldest first', () => {
  const tasks = [task('a', '2027-06-29', false), task('b', '2027-06-27', false), task('c', '2027-06-28', true), task('d', '2027-06-30', false), task('e', '2027-06-28', false, 'wb')];
  assert.deepEqual(leftFromEarlier(tasks, 'wa', '2027-06-30').map(x => x.id), ['b', 'a']);
  assert.deepEqual(leftFromEarlier(tasks, null, '2027-06-30').map(x => x.id), ['b', 'e', 'a']);
});

test('ticking a late task takes it off the earlier list', () => {
  const tasks = [task('a', '2027-06-29', true)];
  assert.equal(leftFromEarlier(tasks, 'wa', '2027-06-30').length, 0);
});

test('the week runs Monday to Sunday, also across a month end', () => {
  const week = weekOf('2027-06-30'); // a Wednesday
  assert.equal(week.length, 7);
  assert.equal(week[0], '2027-06-28');
  assert.equal(week[6], '2027-07-04');
  assert.equal(weekOf('2027-06-28')[0], '2027-06-28'); // Monday is its own week start
  assert.equal(weekOf('2027-07-04')[0], '2027-06-28'); // Sunday belongs to the week before it
});

test('a day with nothing recorded says so, a day with work does not', () => {
  const s = seedState();
  const today = daySummary(s, DEMO_DAY);
  assert.ok(today.total > 0);
  assert.equal(isEmptyDay(today), false);
  assert.equal(isEmptyDay(daySummary(s, isoDayOffset(DEMO_DAY, 3))), true);
});

test('the example day has one task left from yesterday, so the earlier list is shown', () => {
  const s = seedState();
  const left = leftFromEarlier(s.tasks, 'wa', DEMO_DAY);
  assert.equal(left.length, 1);
  assert.equal(left[0].date, isoDayOffset(DEMO_DAY, -1));
});

test('a late task can be dropped only with a reason, and then leaves the earlier list', async () => {
  const { reducer } = await import('../reducer.ts');
  const s = seedState();
  const late = leftFromEarlier(s.tasks, 'wa', DEMO_DAY)[0];
  const noReason = reducer(s, { type: 'task/drop', id: late.id, reason: '  ', date: DEMO_DAY, by: 'coord' });
  assert.equal(leftFromEarlier(noReason.tasks, 'wa', DEMO_DAY).length, 1);
  const dropped = reducer(s, { type: 'task/drop', id: late.id, reason: 'Valve replaced last week', date: DEMO_DAY, by: 'coord' });
  assert.equal(leftFromEarlier(dropped.tasks, 'wa', DEMO_DAY).length, 0);
  assert.equal(dropped.tasks.find(x => x.id === late.id)!.dropped!.reason, 'Valve replaced last week');
});
