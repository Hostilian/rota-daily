// A phone that shares with a team keeps what the server has stored, its own changes not yet sent, and who is looking.
// The state everyone sees is rebuilt from these (see sync.ts). A tap that can be undone waits on the phone until the
// undo bar has gone, so undoing it never has to chase the other phones.
import { demoNow } from './dates.ts';
import { isShared, mergeStored, toShared, type Entry, type Stored, rebuild } from './sync.ts';
import { ONE_TAP, type SessionAction } from './undo.ts';
import type { Role, State } from '../types.ts';
import { allowed } from './roles.ts';

// undoable: ids of taps that can still be undone, newest first, with the phone's clock time they were made.
// key, person and role: this phone's own member key, the person it belongs to and their role (teams started since
// member keys exist). me is only whose day the screen shows; changes always go as the phone's own person.
export type Team = { code: string; me: string; key?: string; person?: string; role?: Role; stored: Stored[]; pending: Entry[]; undoable: { id: string; made: number }[] };

export const UNDO_MS = 10_000;

export const teamState = (t: Team): State => {
  const s = rebuild(t.me, t.stored, t.pending);
  return s.people.some(p => p.id === s.me) ? s : { ...s, people: [...s.people, { id: s.me, name: { owner: 'Owner', coordinator: 'Coordinator', worker: 'Worker' }[t.role ?? 'worker'], role: t.role ?? 'worker' }] };
};

const entryId = () => {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return [...b].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 20);
};

export function teamReduce(t: Team, action: SessionAction, state: State = teamState(t)): Team {
  if (action.type === 'undo') {
    const [last, ...rest] = t.undoable;
    return last ? { ...t, pending: t.pending.filter(e => e.id !== last.id), undoable: rest } : t;
  }
  if (action.type === 'undo/forget') return { ...t, undoable: [] };
  if (action.type === 'me/set') return { ...t, me: action.id };
  if (!isShared(action)) return t; // a fresh start is not something one phone does to the whole team
  const by = t.person ?? t.me;
  if (t.role && !allowed(t.role, by, action)) return t;
  const e: Entry = { id: entryId(), at: demoNow().toISOString(), by, action: toShared(state, action) };
  return { ...t, pending: [...t.pending, e], undoable: ONE_TAP.includes(action.type) ? [{ id: e.id, made: Date.now() }, ...t.undoable] : [] };
}

// What may go to the server now: everything except taps still inside their undo window.
export const sendable = (t: Team, now: number = Date.now()): Entry[] =>
  t.pending.filter(e => { const u = t.undoable.find(x => x.id === e.id); return !u || now - u.made >= UNDO_MS; });

export function received(t: Team, incoming: Stored[], refused: string[] = []): Team {
  const stored = mergeStored(t.stored, incoming);
  const ids = new Set([...stored.map(s => s.id), ...refused]);
  return { ...t, stored, pending: t.pending.filter(e => !ids.has(e.id)), undoable: t.undoable.filter(u => !ids.has(u.id)) };
}

export const cursor = (t: Team): string => t.stored.length ? t.stored[t.stored.length - 1].seq : '';
