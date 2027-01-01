// The server half of sharing between phones. It only stores a team's entries in order and hands back the ones a phone
// has not seen; it never reads or changes what is in them. Runs as a Netlify Function (netlify/functions/team.mts)
// on Netlify Blobs, and in the tests on a memory store.
import type { Entry, Stored } from './teamCode.ts';
import { INVITE_MINUTES, isCode, isInvite, newCode, newInvite } from './teamCode.ts';
import { notify, pushKeys, subId, validSubscription, type Keys, type Send } from './pushServer.ts';

export type BlobStore = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
  delete?(key: string): Promise<void>;
};

// Phone notifications are optional: without them the server only stores and returns entries.
export type Push = { send: Send; makeKeys: () => Keys };

export const LIMITS = { entriesPerCall: 50, entryBytes: 16_000, bodyBytes: 400_000, reply: 500 };
// Wrong invites are counted per minute across all phones; past the limit no invite is accepted until the next minute,
// so trying all 1,048,576 four-character invites would take far longer than an invite lives.
export const INVITE_LIMITS = { wrongPerMinute: 30 };
const ID = /^[A-Za-z0-9_-]{8,64}$/;
const LOCAL_ONLY = ['me/set', 'demo/reset'];

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export function validEntry(e: unknown): e is Entry {
  const x = e as Entry;
  return !!x && typeof x === 'object' && typeof x.id === 'string' && ID.test(x.id) && typeof x.at === 'string' && x.at.length <= 40
    && typeof x.by === 'string' && x.by.length > 0 && x.by.length <= 40 && !!x.action && typeof x.action.type === 'string'
    && !LOCAL_ONLY.includes(x.action.type) && JSON.stringify(x).length <= LIMITS.entryBytes;
}

const seqOf = (now: number, id: string) => `${String(now).padStart(15, '0')}-${id}`;

export async function handle(req: Request, store: BlobStore, now: () => number = Date.now, push?: Push): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  if (req.method !== 'POST') return json(405, { error: 'POST only' });

  if (path === '/api/team/new') {
    for (let i = 0; i < 3; i++) {
      const code = newCode();
      if (await store.get(`t/${code}/meta`)) continue;
      await store.set(`t/${code}/meta`, JSON.stringify({ created: new Date(now()).toISOString() }));
      return json(201, { code });
    }
    return json(500, { error: 'could not make a code' });
  }

  if (path === '/api/push/key') {
    if (!push) return json(501, { error: 'no notifications here' });
    return json(200, { publicKey: (await pushKeys(store, push.makeKeys)).publicKey });
  }

  const inv = path.match(/^\/api\/invite\/([A-Za-z0-9]+)$/);
  if (inv) {
    const minute = Math.floor(now() / 60000);
    const wrongKey = `invite-wrong/${minute}`;
    const wrong = Number((await store.get(wrongKey)) ?? 0);
    if (wrong >= INVITE_LIMITS.wrongPerMinute) return json(429, { error: 'too many tries, wait a minute' });
    const code = inv[1].toUpperCase();
    const raw = isInvite(code) ? await store.get(`invite/${code}`) : null;
    const found = raw ? JSON.parse(raw) as { team: string; expires: number } : null;
    if (!found || found.expires < now()) {
      await store.set(wrongKey, String(wrong + 1));
      if (found) await store.delete?.(`invite/${code}`);
      return json(404, { error: 'no such invite' });
    }
    await store.delete?.(`invite/${code}`); // one phone per invite
    return json(200, { code: found.team });
  }

  const m = path.match(/^\/api\/team\/([A-Z0-9]+)\/(sync|push|invite)$/);
  if (!m) return json(404, { error: 'not found' });
  const code = m[1];
  if (!isCode(code) || !(await store.get(`t/${code}/meta`))) return json(404, { error: 'no such team' });

  if (m[2] === 'invite') {
    for (let i = 0; i < 5; i++) {
      const invite = newInvite();
      if (await store.get(`invite/${invite}`)) continue;
      const expires = now() + INVITE_MINUTES * 60000;
      await store.set(`invite/${invite}`, JSON.stringify({ team: code, expires }));
      return json(201, { invite, expires: new Date(expires).toISOString() });
    }
    return json(500, { error: 'could not make an invite' });
  }

  if (m[2] === 'push') {
    let b: { subscription?: unknown; personId?: unknown; lang?: unknown; off?: unknown };
    try { b = JSON.parse((await req.text()) || '{}'); } catch { return json(400, { error: 'not JSON' }); }
    if (!validSubscription(b.subscription) || typeof b.personId !== 'string' || b.personId.length > 40) return json(400, { error: 'bad subscription' });
    const key = `t/${code}/push/${await subId(b.subscription.endpoint)}`;
    if (b.off) { await store.delete?.(key); return json(200, { on: false }); }
    await store.set(key, JSON.stringify({ subscription: b.subscription, personId: b.personId, lang: b.lang === 'pt' ? 'pt' : 'en' }));
    return json(200, { on: true });
  }

  const text = await req.text();
  if (text.length > LIMITS.bodyBytes) return json(413, { error: 'too large' });
  let body: { after?: unknown; entries?: unknown };
  try { body = JSON.parse(text || '{}'); } catch { return json(400, { error: 'not JSON' }); }
  const entries = Array.isArray(body.entries) ? body.entries : [];
  if (entries.length > LIMITS.entriesPerCall) return json(413, { error: 'too many entries' });
  if (!entries.every(validEntry)) return json(400, { error: 'bad entry' });
  const after = typeof body.after === 'string' ? body.after : '';

  // Store each new entry once. A retry of the same entry finds its marker and is not stored again.
  const fresh: Stored[] = [];
  for (const e of entries) {
    if (await store.get(`t/${code}/id/${e.id}`)) continue;
    const seq = seqOf(now(), e.id);
    const stored: Stored = { id: e.id, at: e.at, by: e.by, action: e.action, seq };
    await store.set(`t/${code}/e/${seq}`, JSON.stringify(stored));
    await store.set(`t/${code}/id/${e.id}`, seq);
    fresh.push(stored);
  }
  const notified = push && fresh.length ? await notify(store, code, fresh, push.send, await pushKeys(store, push.makeKeys)) : { sent: 0, failed: [] };

  const prefix = `t/${code}/e/`;
  const keys = (await store.list(prefix)).map(k => k.slice(prefix.length)).filter(s => s > after).sort();
  const page = keys.slice(0, LIMITS.reply);
  const out: Stored[] = [];
  for (const seq of page) {
    const raw = await store.get(prefix + seq);
    if (raw) out.push(JSON.parse(raw) as Stored);
  }
  return json(200, { entries: out, more: keys.length > page.length, notified });
}

export function memoryStore(): BlobStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    get: async k => data.get(k) ?? null,
    set: async (k, v) => { data.set(k, v); },
    delete: async k => { data.delete(k); },
    list: async p => [...data.keys()].filter(k => k.startsWith(p)),
  };
}
