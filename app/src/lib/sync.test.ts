import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { cleanCode, isCode, isShared, mergeStored, newCode, rebuild, toShared, type Entry, type Stored } from './sync.ts';
import { handle, memoryStore, validEntry } from './syncServer.ts';
import { received, sendable, teamReduce, teamState, UNDO_MS, type Team } from './teamSession.ts';

const entry = (id: string, by: string, action: Entry['action']): Entry => ({ id, at: '2027-06-30T15:00:00.000Z', by, action });
const post = (path: string, body?: unknown, key?: string) => new Request(`http://x${path}`, { method: 'POST', headers: key ? { 'x-member-key': key } : {}, body: body === undefined ? undefined : JSON.stringify(body) });

// A team started before member keys: anyone with the code may send anything. The storage tests use one, so they can
// send as several people; the member tests below start real teams.
const oldTeam = async (store: { set(k: string, v: string): Promise<void> }, code = 'ABCDEFGHJKLM') => { await store.set(`t/${code}/meta`, '{}'); return { code }; };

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
  assert.equal((await handle(post('/api/team/new'), store, now)).status, 201);
  const { code } = await oldTeam(store, 'BCDEFGHJKLMN');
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
  const { code } = await oldTeam(store);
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
  const { code } = await oldTeam(store);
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

test('a new team ties each phone to its person: no key, no access; nobody acts as someone else or beyond their role', async () => {
  const store = memoryStore();
  const call = async (path: string, body: unknown, key?: string) => handle(post(path, body, key), store);
  const made = await (await call('/api/team/new', { personId: 'owner', role: 'owner' })).json() as { code: string; key: string; role: string };
  assert.equal(made.role, 'owner');
  const { code, key: owner } = made;
  assert.equal((await call(`/api/team/${code}/sync`, {})).status, 401); // the code alone is not enough
  assert.equal((await call(`/api/team/${code}/sync`, {}, 'A'.repeat(24))).status, 401);
  // The owner invites Afonso as a worker; his phone gets its own key.
  const { invite } = await (await call(`/api/team/${code}/invite`, { personId: 'wa', role: 'worker' }, owner)).json() as { invite: string };
  const wa = await (await call(`/api/invite/${invite}`, {})).json() as { code: string; key: string; personId: string; role: string };
  assert.deepEqual([wa.code, wa.personId, wa.role], [code, 'wa', 'worker']);
  assert.notEqual(wa.key, owner);
  const open = seedState().tasks.find(t => !t.done)!;
  const mine = entry('hhhhhhhh1', 'wa', { type: 'task/toggle', id: open.id, done: true });
  const asOwner = entry('hhhhhhhh2', 'owner', { type: 'inbox/read', id: 'm' });
  const decide = entry('hhhhhhhh3', 'wa', { type: 'work/decide', id: 'w', waitingFor: null, date: '2027-06-30', message: {} as never });
  const other = entry('hhhhhhhh4', 'wa', { type: 'task/add', task: { ...open, id: 'n', ownerId: 'wb' } });
  const self = entry('hhhhhhhh5', 'wa', { type: 'task/add', task: { ...open, id: 'n2', ownerId: 'wa' } });
  const r = await (await call(`/api/team/${code}/sync`, { entries: [mine, asOwner, decide, other, self] }, wa.key)).json() as { entries: Stored[]; refused: string[]; me: { personId: string } };
  assert.deepEqual(r.entries.map(e => e.id), ['hhhhhhhh1', 'hhhhhhhh5']);
  assert.deepEqual(r.refused, ['hhhhhhhh2', 'hhhhhhhh3', 'hhhhhhhh4']);
  assert.equal(r.me.personId, 'wa');
  // A worker cannot invite; a coordinator cannot make an owner.
  assert.equal((await call(`/api/team/${code}/invite`, { personId: 'wb', role: 'worker' }, wa.key)).status, 403);
  const co = await (await call(`/api/invite/${(await (await call(`/api/team/${code}/invite`, { personId: 'coord', role: 'coordinator' }, owner)).json() as { invite: string }).invite}`, {})).json() as { key: string };
  assert.equal((await call(`/api/team/${code}/invite`, { personId: 'x', role: 'owner' }, co.key)).status, 403);
  assert.equal((await call(`/api/team/${code}/invite`, { personId: 'wb', role: 'worker' }, co.key)).status, 201);
  // Only hashes of the keys are kept.
  assert.equal([...store.data.entries()].some(([k, v]) => k.includes(owner) || v.includes(owner) || v.includes(wa.key)), false);
});

test('on a member phone, the person is fixed and what is not theirs to do is not even queued', () => {
  const t0: Team = { code: 'ABCDEFGHJKLM', me: 'wa', key: 'K'.repeat(24), person: 'wa', role: 'worker', stored: [], pending: [], undoable: [] };
  const looking = teamReduce(t0, { type: 'me/set', id: 'owner' }); // the screen may show the owner's day
  assert.equal(teamReduce(looking, { type: 'inbox/read', id: 'm' }).pending[0].by, 'wa'); // but changes go as Afonso
  assert.equal(teamReduce(looking, { type: 'work/decide', id: 'w', waitingFor: null, date: '2027-06-30', message: {} as never }).pending.length, 0);
  assert.equal(teamReduce(t0, { type: 'work/decide', id: 'w', waitingFor: null, date: '2027-06-30', message: {} as never }).pending.length, 0);
  assert.equal(teamReduce(t0, { type: 'inbox/read', id: 'm' }).pending.length, 1);
  const refused = received({ ...t0, pending: [entry('iiiiiiii1', 'wa', { type: 'inbox/read', id: 'm' })] }, [], ['iiiiiiii1']);
  assert.equal(refused.pending.length, 0);
});

test('a new team can clear the example lists, and only its owner may', () => {
  const s = rebuild('owner', [{ ...entry('jjjjjjjj1', 'owner', { type: 'team/fresh' }), seq: '1' }], []);
  assert.deepEqual([s.tasks.length, s.alerts.length, s.works.length, s.weeklyReports.length], [0, 0, 0, 0]);
  assert.equal(s.blocks.length, seedState().blocks.length);
  const t0: Team = { code: 'ABCDEFGHJKLM', me: 'coord', key: 'K'.repeat(24), person: 'coord', role: 'coordinator', stored: [], pending: [], undoable: [] };
  assert.equal(teamReduce(t0, { type: 'team/fresh' }).pending.length, 0);
});

test('a crew marks rows done on its job', () => {
  const s = rebuild('wa', [
    { ...entry('rrrrrrrr1', 'wa', { type: 'task/row', id: 't1' }), seq: '1' },
    { ...entry('rrrrrrrr2', 'wa', { type: 'task/row', id: 't1' }), seq: '2' },
  ], []);
  assert.equal(s.tasks.find(x => x.id === 't1')!.rows, 2);
});

test('farm data: only the team phones read it, each role its part, and a removed phone is shut out', async () => {
  const store = memoryStore();
  const owner = await (await handle(post('/api/team/new', { personId: 'owner', role: 'owner' }), store)).json() as { code: string; key: string };
  const join = async (personId: string, role: string) => {
    const inv = await (await handle(post(`/api/team/${owner.code}/invite`, { personId, role }, owner.key), store)).json() as { invite: string };
    return (await (await handle(post(`/api/invite/${inv.invite}`), store)).json() as { key: string }).key;
  };
  const coord = await join('coord', 'coordinator');
  const worker = await join('wa', 'worker');
  const farmFile = { name: 'F', water: { report: 'r', dataUntil: 'd', systems: [] }, orchards: [{ id: 'o1', name: 'A', polygon: [], soil: { pH: 7 }, leafN: [{ date: 'd', pct: 2, lab: 'L' }] }], stock: [{ store: 's' }] };
  const farm = (key?: string, body: unknown = {}) => handle(post(`/api/team/${owner.code}/farm`, body, key), store);
  assert.equal((await farm(owner.key)).status, 404, 'nothing loaded yet');
  assert.equal((await farm(coord, { farm: farmFile })).status, 403, 'only the owner loads it');
  assert.equal((await farm(owner.key, { farm: { nope: 1 } })).status, 400);
  assert.equal((await farm(owner.key, { farm: farmFile })).status, 200);
  assert.equal((await farm()).status, 401, 'no key');
  assert.equal((await farm('Q'.repeat(24))).status, 401, 'a made-up key');
  const asCoord = (await (await farm(coord)).json() as { farm: typeof farmFile }).farm;
  assert.deepEqual(asCoord.orchards[0].soil, { pH: 7 });
  const asWorker = (await (await farm(worker)).json() as { farm: Record<string, unknown> & { orchards: Record<string, unknown>[] } }).farm;
  assert.equal(asWorker.stock, undefined);
  assert.equal(asWorker.water, undefined);
  assert.equal(asWorker.orchards[0].soil, undefined);
  assert.equal(asWorker.orchards[0].leafN, undefined);
  // The owner lists the phones and takes the worker's out; that phone can no longer read or sync.
  assert.equal((await handle(post(`/api/team/${owner.code}/members`, {}, worker), store)).status, 403);
  const phones = (await (await handle(post(`/api/team/${owner.code}/members`, {}, owner.key), store)).json() as { phones: { phone: string; personId: string; thisPhone: boolean }[] }).phones;
  assert.equal(phones.length, 3);
  const w = phones.find(x => x.personId === 'wa')!;
  const me = phones.find(x => x.thisPhone)!;
  assert.equal((await handle(post(`/api/team/${owner.code}/remove`, { phone: w.phone }, coord), store)).status, 403, 'only the owner');
  assert.equal((await handle(post(`/api/team/${owner.code}/remove`, { phone: me.phone }, owner.key), store)).status, 400, 'not your own');
  assert.equal((await handle(post(`/api/team/${owner.code}/remove`, { phone: w.phone }, owner.key), store)).status, 200);
  assert.equal((await farm(worker)).status, 401);
  assert.equal((await handle(post(`/api/team/${owner.code}/sync`, {}, worker), store)).status, 401);
  // A team from before member keys never holds farm data.
  const old = await oldTeam(store, 'ZZZZZZZZZZZZ');
  assert.equal((await handle(post(`/api/team/${old.code}/farm`, { farm: farmFile }), store)).status, 403);
  // Another team's phone cannot read it.
  const other = await (await handle(post('/api/team/new', { personId: 'owner', role: 'owner' }), store)).json() as { key: string };
  assert.equal((await farm(other.key)).status, 401);
});

test('the team link: only an owner makes it; its secret lets a phone in with the role it picks, until replaced or off', async () => {
  const store = memoryStore();
  const started = await (await handle(post('/api/team/new', { personId: 'owner', role: 'owner' }), store)).json() as { code: string; key: string };
  const invite = await (await handle(post(`/api/team/${started.code}/invite`, { personId: 'coord', role: 'coordinator' }, started.key), store)).json() as { invite: string };
  const coord = await (await handle(post(`/api/invite/${invite.invite}`), store)).json() as { key: string };
  assert.equal((await handle(post(`/api/team/${started.code}/link`, {}, coord.key), store)).status, 403);
  const made = await (await handle(post(`/api/team/${started.code}/link`, {}, started.key), store)).json() as { secret: string };
  assert.ok(made.secret.length >= 24);
  assert.equal([...store.data.values()].join().includes(made.secret), false); // only its hash is kept
  const joined = await (await handle(post(`/api/link/${started.code}`, { secret: made.secret, role: 'owner' }), store)).json() as { key: string; role: string };
  assert.equal(joined.role, 'owner');
  assert.equal((await handle(post(`/api/team/${started.code}/sync`, { entries: [] }, joined.key), store)).status, 200);
  assert.equal((await handle(post(`/api/link/${started.code}`, { secret: made.secret.replace(/.$/, c => (c === 'A' ? 'B' : 'A')), role: 'owner' }), store)).status, 404);
  const phones = await (await handle(post(`/api/team/${started.code}/members`, {}, started.key), store)).json() as { phones: { viaLink?: boolean }[] };
  assert.equal(phones.phones.filter(p => p.viaLink).length, 1);
  await handle(post(`/api/team/${started.code}/link`, {}, started.key), store); // replaced
  assert.equal((await handle(post(`/api/link/${started.code}`, { secret: made.secret, role: 'worker' }), store)).status, 404);
  const again = await (await handle(post(`/api/team/${started.code}/link`, {}, started.key), store)).json() as { secret: string };
  await handle(post(`/api/team/${started.code}/link`, { off: true }, started.key), store);
  assert.equal((await handle(post(`/api/link/${started.code}`, { secret: again.secret, role: 'worker' }), store)).status, 404);
  assert.equal((await handle(post(`/api/team/${started.code}/sync`, { entries: [] }, joined.key), store)).status, 200); // phones already in stay in
});
