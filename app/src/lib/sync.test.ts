import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { cleanCode, isCode, isShared, mergeStored, newCode, rebuild, toShared, type Entry, type Stored } from './sync.ts';
import { handle, memoryStore, validEntry } from './syncServer.ts';
import { received, sendable, teamReduce, teamState, UNDO_MS, type Team } from './teamSession.ts';

const entry = (id: string, by: string, action: Entry['action']): Entry => ({ id, at: '2027-06-30T15:00:00.000Z', by, action });
const post = (path: string, body?: unknown) => new Request(`http://x${path}`, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

test('two phones that tick the same task end up with it ticked, not unticked', () => {
  const seed = seedState();
  const open = seed.tasks.find(t => !t.done)!;
  // Each phone saw the task open and meant "done".
  const a = entry('aaaaaaaa1', 'wa', toShared(seed, { type: 'task/toggle', id: open.id }));
  const b = entry('bbbbbbbb1', 'wb', toShared(seed, { type: 'task/toggle', id: open.id }));
  const state = rebuild('own', [{ ...a, seq: '1' }, { ...b, seq: '2' }], []);
  assert.equal(state.tasks.find(t => t.id === open.id)!.done, true);
  assert.equal(state.log.filter(l => l.at === a.at).length, 1); // one "done" line, by the first
  assert.equal(state.log[0].who, 'wa');
  assert.equal(state.me, 'own'); // whoever is looking stays who they are
});

test('a change not yet on the server shows at once and is not applied twice', () => {
  const open = seedState().tasks.find(t => !t.done)!;
  const e = entry('cccccccc1', 'wa', { type: 'task/toggle', id: open.id, done: true });
  const once = rebuild('wa', [{ ...e, seq: '1' }], [e]);
  assert.equal(once.tasks.find(t => t.id === open.id)!.done, true);
  assert.equal(once.log.length, rebuild('wa', [], [e]).log.length);
});

test('an entry that no longer fits is skipped, the rest still apply', () => {
  const open = seedState().tasks.find(t => !t.done)!;
  const bad = entry('dddddddd1', 'wa', { type: 'task/drop', id: 'gone', reason: 'x', date: '2027-06-30', by: 'wa' });
  const good = entry('dddddddd2', 'wa', { type: 'task/toggle', id: open.id, done: true });
  const state = rebuild('wa', [{ ...bad, seq: '1' }, { ...good, seq: '2' }], []);
  assert.equal(state.tasks.find(t => t.id === open.id)!.done, true);
});

test('who is looking and a fresh start are never shared', () => {
  assert.equal(isShared({ type: 'me/set', id: 'wa' }), false);
  assert.equal(isShared({ type: 'demo/reset' }), false);
  assert.equal(validEntry(entry('eeeeeeee1', 'wa', { type: 'demo/reset' })), false);
});

test('merging keeps server order and drops repeats', () => {
  const s = (id: string, seq: string): Stored => ({ ...entry(id, 'wa', { type: 'inbox/read', id: 'm' }), seq });
  const merged = mergeStored([s('aaaaaaaa', '2')], [s('bbbbbbbb', '1'), s('aaaaaaaa', '2')]);
  assert.deepEqual(merged.map(x => x.id), ['bbbbbbbb', 'aaaaaaaa']);
});

test('team codes are long, random and easy to read out', () => {
  const c = newCode();
  assert.equal(isCode(c), true);
  assert.equal(/[01IO]/.test(c), false);
  assert.equal(cleanCode(c.slice(0, 4) + '-' + c.slice(4).toLowerCase()), c);
  assert.notEqual(newCode(), c);
});

test('server: a team is made, entries are stored once and come back in order', async () => {
  const store = memoryStore();
  let clock = 1000;
  const now = () => clock++;
  const made = await handle(post('/api/team/new'), store, now);
  assert.equal(made.status, 201);
  const { code } = await made.json() as { code: string };
  const e1 = entry('ffffffff1', 'wa', { type: 'inbox/read', id: 'm1' });
  const e2 = entry('ffffffff2', 'wb', { type: 'inbox/read', id: 'm2' });
  const r1 = await (await handle(post(`/api/team/${code}/sync`, { after: '', entries: [e1] }), store, now)).json() as { entries: Stored[] };
  assert.deepEqual(r1.entries.map(e => e.id), ['ffffffff1']);
  // A retry of e1 with e2: e1 is not stored again, and asking after e1 returns only e2.
  const r2 = await (await handle(post(`/api/team/${code}/sync`, { after: r1.entries[0].seq, entries: [e1, e2] }), store, now)).json() as { entries: Stored[] };
  assert.deepEqual(r2.entries.map(e => e.id), ['ffffffff2']);
  assert.equal([...store.data.keys()].filter(k => k.includes('/e/')).length, 2);
});

test('server: unknown teams, bad entries and wrong methods are refused', async () => {
  const store = memoryStore();
  assert.equal((await handle(post('/api/team/ABCDEFGHJKLM/sync', {}), store)).status, 404);
  const { code } = await (await handle(post('/api/team/new'), store)).json() as { code: string };
  assert.equal((await handle(post(`/api/team/${code}/sync`, { entries: [{ id: 'x' }] }), store)).status, 400);
  assert.equal((await handle(new Request(`http://x/api/team/${code}/sync`, { method: 'PUT', body: '{}' }), store)).status, 405);
  const many = Array.from({ length: 51 }, (_, i) => entry(`gggggggg${i}`, 'wa', { type: 'inbox/read', id: 'm' }));
  assert.equal((await handle(post(`/api/team/${code}/sync`, { entries: many }), store)).status, 413);
  assert.equal((await handle(new Request(`http://x/api/team/${code}/sync`, { method: 'POST', body: '{nope' }), store)).status, 400);
});

test('an undoable tap waits on the phone; undone in time, it never reaches the team', () => {
  const t0: Team = { code: 'ABCDEFGHJKLM', me: 'co', stored: [], pending: [], undoable: [] };
  const alert = seedState().alerts[0];
  const acked = teamReduce(t0, { type: 'alert/ack', id: alert.id, task: null });
  assert.equal(acked.pending.length, 1);
  assert.equal(sendable(acked, Date.now()).length, 0); // still inside the undo window
  assert.equal(sendable(acked, Date.now() + UNDO_MS).length, 1);
  const undone = teamReduce(acked, { type: 'undo' });
  assert.equal(undone.pending.length, 0);
  assert.deepEqual(teamState(undone).alerts, teamState(t0).alerts);
});

test('a phone switching who is looking, or a reset, sends nothing', () => {
  const t0: Team = { code: 'ABCDEFGHJKLM', me: 'co', stored: [], pending: [], undoable: [] };
  const t1 = teamReduce(teamReduce(t0, { type: 'me/set', id: 'wa' }), { type: 'demo/reset' });
  assert.equal(t1.me, 'wa');
  assert.equal(t1.pending.length, 0);
});

test('what the server stored leaves the phone\'s queue', () => {
  const t0: Team = { code: 'ABCDEFGHJKLM', me: 'wa', stored: [], pending: [], undoable: [] };
  const t1 = teamReduce(t0, { type: 'inbox/read', id: 'm' });
  const t2 = received(t1, [{ ...t1.pending[0], seq: '1' }]);
  assert.equal(t2.pending.length, 0);
  assert.equal(t2.stored.length, 1);
});

test('an entry naming someone the app does not know is skipped, so no page breaks', () => {
  const seed = seedState();
  const alert = { id: 'zz', level: 'urgent' as const, text: 'x', authorId: 'nobody', createdAt: '2027-06-30T10:00:00.000Z', acknowledged: false };
  const s = rebuild(seed.me, [{ id: 'e1', seq: '1', at: '2027-06-30T10:00:00.000Z', by: seed.people[0].id, action: { type: 'alert/add', alert } as never }], []);
  assert.equal(s.alerts.some(a => a.id === 'zz'), false);
  const s2 = rebuild(seed.me, [{ id: 'e2', seq: '2', at: '2027-06-30T10:00:00.000Z', by: 'nobody', action: { type: 'inbox/read', id: 'm' } as never }], []);
  assert.deepEqual(s2.log, seed.log);
});

test('a 4-letter invite works once, runs out after 10 minutes, and guessing is cut short', async () => {
  const store = memoryStore();
  let clock = Date.UTC(2027, 0, 1, 12);
  const now = () => clock;
  const post = (path: string) => handle(new Request(`http://x${path}`, { method: 'POST' }), store, now);
  const { code } = await (await post('/api/team/new')).json() as { code: string };
  const { invite } = await (await post(`/api/team/${code}/invite`)).json() as { invite: string };
  assert.equal(invite.length, 4);
  assert.deepEqual(await (await post(`/api/invite/${invite.toLowerCase()}`)).json(), { code });
  assert.equal((await post(`/api/invite/${invite}`)).status, 404); // used
  const { invite: late } = await (await post(`/api/team/${code}/invite`)).json() as { invite: string };
  clock += 11 * 60_000;
  assert.equal((await post(`/api/invite/${late}`)).status, 404); // run out
  assert.equal((await post('/api/team/ZZZZZZZZZZZZ/invite')).status, 404); // no such team
  clock += 60_000; // a fresh minute, so the wrong tries above do not count
  const statuses: number[] = [];
  for (let i = 0; i < 35; i++) statuses.push((await post('/api/invite/QQQQ')).status);
  assert.equal(statuses.filter(x => x === 404).length, 30);
  assert.equal(statuses.at(-1), 429);
  clock += 60_000;
  assert.equal((await post('/api/invite/QQQQ')).status, 404); // a new minute
});
