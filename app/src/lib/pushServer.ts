// Phone notifications for a team: an urgent alert reaches everyone else, a new task reaches the person it is for.
// Web push needs a key pair. The server makes its own on first use and keeps it in its store; the private half
// never leaves the server, so nobody has to create or copy a key.
import type { BlobStore } from './syncServer.ts';
import type { Stored } from './teamCode.ts';
import { ptDictionary } from '../i18nDict.ts';

export type Keys = { publicKey: string; privateKey: string };
export type Subscription = { endpoint: string; keys: { p256dh: string; auth: string } };
export type Subscriber = { subscription: Subscription; personId: string; lang: 'en' | 'pt' };
export type Message = { title: string; body: string; url: string };
// Sends one message; returns the push service's status (404 or 410: the phone has gone, forget it).
export type Send = (to: Subscription, message: Message, keys: Keys) => Promise<number>;

const KEY_PATH = 'push/vapid';

export async function pushKeys(store: BlobStore, make: () => Keys): Promise<Keys> {
  const saved = await store.get(KEY_PATH);
  if (saved) return JSON.parse(saved) as Keys;
  const keys = make();
  await store.set(KEY_PATH, JSON.stringify(keys));
  return keys;
}

export function validSubscription(s: unknown): s is Subscription {
  const x = s as Subscription;
  return !!x && typeof x.endpoint === 'string' && /^https:\/\//.test(x.endpoint) && x.endpoint.length < 1000
    && !!x.keys && typeof x.keys.p256dh === 'string' && typeof x.keys.auth === 'string' && x.keys.p256dh.length < 200 && x.keys.auth.length < 100;
}

// A short, stable name for a phone's subscription, so the same phone subscribing again replaces itself.
export async function subId(endpoint: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}

const say = (lang: 'en' | 'pt', text: string, vars: Record<string, unknown> = {}): string => {
  const base = lang === 'pt' ? ptDictionary[text] ?? text : text;
  return base.replace(/\{(\w+)\}/g, (_, k) => {
    const v = vars[k];
    if (v && typeof v === 'object' && 'key' in (v as object)) { const n = v as { key: string; vars?: Record<string, unknown> }; return say(lang, n.key, n.vars ?? {}); }
    return v === undefined ? '' : say(lang, String(v));
  });
};

// Who hears about an entry, and what they read. People are told about what others did, never about their own taps.
export function messagesFor(e: Stored, subs: Subscriber[]): { to: Subscriber; message: Message }[] {
  const a = e.action;
  if (a.type === 'alert/add' && a.alert.level === 'urgent') {
    return subs.filter(s => s.personId !== e.by).map(to => ({
      to, message: { title: say(to.lang, 'Rota Unica · urgent'), body: say(to.lang, a.alert.text), url: './#/today' },
    }));
  }
  // A task made on its own, or from an urgent alert someone has seen.
  const task = a.type === 'task/add' ? a.task : a.type === 'alert/ack' ? a.task : null;
  if (task && task.ownerId !== e.by && !task.done) {
    return subs.filter(s => s.personId === task.ownerId).map(to => ({
      to, message: { title: say(to.lang, 'A new task for you'), body: say(to.lang, task.text, task.vars as Record<string, unknown>), url: './#/today' },
    }));
  }
  return [];
}

export async function subscribers(store: BlobStore, code: string): Promise<(Subscriber & { key: string })[]> {
  const out: (Subscriber & { key: string })[] = [];
  for (const key of await store.list(`t/${code}/push/`)) {
    const raw = await store.get(key);
    if (raw) out.push({ ...(JSON.parse(raw) as Subscriber), key });
  }
  return out;
}

// Sends what the new entries call for. A phone that has gone is forgotten; any other failure is left for next time.
// Returns how many went, and the push service's answer for each that did not (a number only, nothing about the phone).
export async function notify(store: BlobStore, code: string, entries: Stored[], send: Send, keys: Keys): Promise<{ sent: number; failed: number[] }> {
  const subs = await subscribers(store, code);
  const failed: number[] = [];
  if (!subs.length) return { sent: 0, failed };
  let sent = 0;
  for (const e of entries) {
    for (const { to, message } of messagesFor(e, subs)) {
      try {
        const status = await send(to.subscription, message, keys);
        if (status === 404 || status === 410) await store.delete?.((to as Subscriber & { key: string }).key);
        if (status < 300) sent++; else failed.push(status);
      } catch { failed.push(0); /* the push service did not answer: the change itself is stored, so nothing is lost */ }
    }
  }
  return { sent, failed };
}
