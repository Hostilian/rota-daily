import { test } from 'node:test';
import assert from 'node:assert/strict';
import { messagesFor, type Keys, type Message, type Subscription } from './pushServer.ts';
import { handle, memoryStore, type Push } from './syncServer.ts';

const sub = (n: string): Subscription => ({ endpoint: `https://push.example/${n}`, keys: { p256dh: 'p'.repeat(20), auth: 'a'.repeat(10) } });
const post = (path: string, body?: unknown) => new Request(`http://x${path}`, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });
const at = '2027-06-30T15:00:00.000Z';

// A team started before member keys: anyone with the code may send anything. The storage tests use one, so they can
// send as several people; the member tests below start real teams.
const oldTeam = async (store: { set(k: string, v: string): Promise<void> }, code = 'ABCDEFGHJKLM') => { await store.set(`t/${code}/meta`, '{}'); return { code }; };

function fakePush(status = 201) {
  const sent: { to: string; message: Message }[] = [];
  const push: Push = { makeKeys: (): Keys => ({ publicKey: 'PUB', privateKey: 'PRIV' }), send: async (to, message) => { sent.push({ to: to.endpoint, message }); return status; } };
  return { push, sent };
}

test('an urgent alert reaches everyone else in their language; a new task only the person it is for', () => {
  const subs = [
    { subscription: sub('wa'), personId: 'wa', lang: 'en' as const },
    { subscription: sub('wb'), personId: 'wb', lang: 'pt' as const },
    { subscription: sub('co'), personId: 'co', lang: 'en' as const },
  ];
  const alert = messagesFor({ id: 'aaaaaaaa', seq: '1', at, by: 'co', action: { type: 'alert/add', alert: { id: 'x', level: 'urgent', text: 'Burst pipe', date: '2027-06-30' } as never } }, subs);
  assert.deepEqual(alert.map(m => m.to.personId), ['wa', 'wb']);
  assert.equal(alert[1].message.title, 'Rota Unica · urgente');
  const task = messagesFor({ id: 'bbbbbbbb', seq: '2', at, by: 'co', action: { type: 'task/add', task: { id: 't', text: 'Clean the filters', ownerId: 'wb', date: '2027-06-30', done: false } as never } }, subs);
  assert.deepEqual(task.map(m => m.to.personId), ['wb']);
  assert.equal(task[0].message.body === 'Clean the filters', false); // read in Portuguese
  const own = messagesFor({ id: 'cccccccc', seq: '3', at, by: 'wb', action: { type: 'task/add', task: { id: 't2', text: 'x', ownerId: 'wb', date: '2027-06-30', done: false } as never } }, subs);
  assert.equal(own.length, 0);
  const fromAlert = messagesFor({ id: 'ffffffff', seq: '5', at, by: 'co', action: { type: 'alert/ack', id: 'x', task: { id: 't3', text: 'Clean the filters', ownerId: 'wa', date: '2027-06-30', done: false } as never } }, subs);
  assert.deepEqual(fromAlert.map(m => m.to.personId), ['wa']);
  const tick = messagesFor({ id: 'dddddddd', seq: '4', at, by: 'wa', action: { type: 'task/toggle', id: 't', done: true } }, subs);
  assert.equal(tick.length, 0);
});

test('server: a phone subscribes, hears about a new task once, and is forgotten when it has gone', async () => {
  const store = memoryStore();
  const { push, sent } = fakePush();
  const { code } = await oldTeam(store);
  assert.equal((await (await handle(post('/api/push/key'), store, Date.now, push)).json() as { publicKey: string }).publicKey, 'PUB');
  assert.equal((await handle(post(`/api/team/${code}/push`, { subscription: sub('wb'), personId: 'wb', lang: 'en' }), store, Date.now, push)).status, 200);
  const e = { id: 'eeeeeeee1', at, by: 'co', action: { type: 'task/add', task: { id: 'n1', text: 'Clean the filters', ownerId: 'wb', date: '2027-06-30', done: false } } };
  await handle(post(`/api/team/${code}/sync`, { entries: [e] }), store, Date.now, push);
  await handle(post(`/api/team/${code}/sync`, { entries: [e] }), store, Date.now, push); // a retry sends nothing new
  assert.equal(sent.length, 1);
  assert.equal(sent[0].message.body, 'Clean the filters');
  assert.deepEqual([...store.data.entries()].filter(([, v]) => v.includes('PRIV')).map(([k]) => k), ['push/vapid']); // the private key is kept in one place, and never sent out

  const gone = fakePush(410);
  const e2 = { ...e, id: 'eeeeeeee2', action: { ...e.action, task: { ...e.action.task, id: 'n2' } } };
  await handle(post(`/api/team/${code}/sync`, { entries: [e2] }), store, Date.now, gone.push);
  assert.equal([...store.data.keys()].filter(k => k.includes('/push/')).length, 0);
});

test('server: bad subscriptions are refused, and without notifications the key is not offered', async () => {
  const store = memoryStore();
  const { push } = fakePush();
  const { code } = await oldTeam(store);
  assert.equal((await handle(post(`/api/team/${code}/push`, { subscription: { endpoint: 'http://not-https' }, personId: 'wa' }), store, Date.now, push)).status, 400);
  assert.equal((await handle(post('/api/push/key'), store)).status, 501);
});

test('server: on a new team, notifications go to the person the phone belongs to, whatever it says', async () => {
  const store = memoryStore();
  const { push } = fakePush();
  const { code, key } = await (await handle(post('/api/team/new'), store, Date.now, push)).json() as { code: string; key: string };
  const r = await handle(new Request(`http://x/api/team/${code}/push`, { method: 'POST', headers: { 'x-member-key': key }, body: JSON.stringify({ subscription: sub('o'), personId: 'wb', lang: 'en' }) }), store, Date.now, push);
  assert.equal(r.status, 200);
  const saved = [...store.data.entries()].find(([k]) => k.includes('/push/'))![1];
  assert.equal(JSON.parse(saved).personId, 'owner');
  assert.equal((await handle(post(`/api/team/${code}/push`, { subscription: sub('o'), personId: 'wb' }), store, Date.now, push)).status, 401);
});
