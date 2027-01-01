// The server half of sharing between phones. It only stores a team's entries in order and hands back the ones a phone
// has not seen; it never reads or changes what is in them. Runs as a Netlify Function (netlify/functions/team.mts)
// on Netlify Blobs, and in the tests on a memory store.
import type { Entry, Stored } from './teamCode.ts';
import { INVITE_MINUTES, isCode, isInvite, isKey, newCode, newInvite, newKey } from './teamCode.ts';
import { allowed, isLead, mayInvite } from './roles.ts';
import type { Role } from '../types.ts';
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

// A member is one phone: the person it belongs to and that person's role. Teams started before member keys existed
// have none and work as before (anyone with the team code); every team started since checks each phone.
type Member = { personId: string; role: Role };
const ROLES: Role[] = ['owner', 'coordinator', 'worker'];
const PERSON = /^[A-Za-z0-9_-]{1,40}$/;
const validMember = (b: { personId?: unknown; role?: unknown }): b is Member =>
  typeof b.personId === 'string' && PERSON.test(b.personId) && ROLES.includes(b.role as Role);

async function addMember(store: BlobStore, code: string, m: Member & { name?: string }): Promise<string> {
  const key = newKey();
  await store.set(`t/${code}/m/${await subId(key)}`, JSON.stringify({ personId: m.personId, role: m.role, joined: new Date().toISOString() }));
  return key;
}

// undefined: an old team without member keys. null: a new team and this phone has no valid key.
async function memberOf(req: Request, store: BlobStore, code: string, meta: { members?: boolean }): Promise<Member | null | undefined> {
  if (!meta.members) return undefined;
  const key = req.headers.get('x-member-key');
  if (!isKey(key)) return null;
  const raw = await store.get(`t/${code}/m/${await subId(key)}`);
  return raw ? JSON.parse(raw) as Member : null;
}

export async function handle(req: Request, store: BlobStore, now: () => number = Date.now, push?: Push): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  if (req.method !== 'POST') return json(405, { error: 'POST only' });

  if (path === '/api/team/new') {
    // The phone that starts the team says who it is; it becomes that person, with that role, in its own team.
    let b: { personId?: unknown; role?: unknown } = {};
    try { b = JSON.parse((await req.text()) || '{}'); } catch { return json(400, { error: 'not JSON' }); }
    const first: Member = validMember(b) ? { personId: b.personId, role: b.role } : { personId: 'owner', role: 'owner' };
    for (let i = 0; i < 3; i++) {
      const code = newCode();
      if (await store.get(`t/${code}/meta`)) continue;
      await store.set(`t/${code}/meta`, JSON.stringify({ created: new Date(now()).toISOString(), members: true }));
      const key = await addMember(store, code, first);
      return json(201, { code, key, ...first });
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
    const found = raw ? JSON.parse(raw) as { team: string; expires: number; personId?: string; role?: Role } : null;
    if (!found || found.expires < now()) {
      await store.set(wrongKey, String(wrong + 1));
      if (found) await store.delete?.(`invite/${code}`);
      return json(404, { error: 'no such invite' });
    }
    await store.delete?.(`invite/${code}`); // one phone per invite
    if (found.personId && found.role) {
      const m: Member = { personId: found.personId, role: found.role };
      return json(200, { code: found.team, key: await addMember(store, found.team, m), ...m });
    }
    return json(200, { code: found.team });
  }

  const m = path.match(/^\/api\/team\/([A-Z0-9]+)\/(sync|push|invite)$/);
  if (!m) return json(404, { error: 'not found' });
  const code = m[1];
  const metaRaw = isCode(code) ? await store.get(`t/${code}/meta`) : null;
  if (!metaRaw) return json(404, { error: 'no such team' });
  const member = await memberOf(req, store, code, JSON.parse(metaRaw) as { members?: boolean });
  if (member === null) return json(401, { error: 'this phone is not a member of the team' });

  if (m[2] === 'invite') {
    // The owner or coordinator says who the invite is for; the phone that uses it becomes that person.
    let b: { personId?: unknown; role?: unknown; name?: unknown } = {};
    try { b = JSON.parse((await req.text()) || '{}'); } catch { return json(400, { error: 'not JSON' }); }
    const who = validMember(b) ? { personId: b.personId, role: b.role } : null;
    if (member && (!who || !isLead(member.role) || !mayInvite(member.role, who.role))) return json(403, { error: 'not yours to invite' });
    for (let i = 0; i < 5; i++) {
      const invite = newInvite();
      if (await store.get(`invite/${invite}`)) continue;
      const expires = now() + INVITE_MINUTES * 60000;
      await store.set(`invite/${invite}`, JSON.stringify({ team: code, expires, ...(who ?? {}) }));
      return json(201, { invite, expires: new Date(expires).toISOString() });
    }
    return json(500, { error: 'could not make an invite' });
  }

  if (m[2] === 'push') {
    let b: { subscription?: unknown; personId?: unknown; lang?: unknown; off?: unknown };
    try { b = JSON.parse((await req.text()) || '{}'); } catch { return json(400, { error: 'not JSON' }); }
    if (member) b.personId = member.personId; // notifications go to the person this phone belongs to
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
  // A change made as someone else, or one that is not this person's to make, is refused and not stored; the phone
  // drops it and says so.
  const fresh: Stored[] = [];
  const refused: string[] = [];
  for (const e of entries) {
    if (member && (e.by !== member.personId || !allowed(member.role, member.personId, e.action))) { refused.push(e.id); continue; }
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
  return json(200, { entries: out, more: keys.length > page.length, notified, refused, ...(member ? { me: member } : {}) });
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
