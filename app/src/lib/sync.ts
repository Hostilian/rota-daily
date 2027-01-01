// Sharing between phones. Every change a phone makes is one entry in the team's list on the server, and every phone
// rebuilds the same state from the starting data plus that list, in the server's order. Nothing is merged by guesswork.
import { seedState } from '../data.ts';
import { reducer } from '../reducer.ts';
import type { Action, State } from '../types.ts';
import { logLine } from './log.ts';

export type { Entry, Stored } from './teamCode.ts';
import type { Entry, Stored } from './teamCode.ts';

// Who is looking and a fresh start stay on each phone.
const LOCAL: Action['type'][] = ['me/set', 'demo/reset'];
export const isShared = (a: Action): boolean => !LOCAL.includes(a.type);

// A flip means different things on two phones that have not caught up, so send what the tap meant.
export function toShared(state: State, a: Action): Action {
  if (a.type === 'task/toggle' && a.done === undefined) {
    const t = state.tasks.find(x => x.id === a.id);
    return t ? { ...a, done: !t.done } : a;
  }
  if (a.type === 'goal/toggle' && a.done === undefined) {
    const g = state.goals.find(x => x.id === a.id);
    return g ? { ...a, done: !g.done } : a;
  }
  return a;
}

// One entry, written as the person who made it, at the time they made it. A change that no longer fits (an item
// another phone removed) is skipped rather than stopping the whole list.
// Every person an entry names must be someone this app knows, or the pages that show names would break.
const PERSON_FIELDS = new Set(['by', 'ownerId', 'authorId', 'personId', 'who', 'askedId']);
export function namesKnownPeople(state: State, e: Entry): boolean {
  const known = new Set(state.people.map(p => p.id));
  const bad = (v: unknown, key = ''): boolean => {
    if (PERSON_FIELDS.has(key) && typeof v === 'string') return !known.has(v);
    if (Array.isArray(v)) return v.some(x => bad(x));
    if (v && typeof v === 'object') return Object.entries(v).some(([k, x]) => bad(x, k));
    return false;
  };
  return !bad(e.by, 'by') && !bad(e.action);
}

export function apply(state: State, e: Entry): State {
  if (!namesKnownPeople(state, e)) return state;
  try {
    const as = { ...state, me: e.by };
    const next = reducer(as, e.action);
    const line = logLine(as, e.action);
    return { ...(line ? { ...next, log: [{ at: e.at, who: e.by, line }, ...next.log] } : next), me: state.me };
  } catch {
    return state;
  }
}

export function rebuild(me: string, stored: Stored[], pending: Entry[], seed: State = seedState()): State {
  const start = { ...seed, me, log: seed.log };
  const seen = new Set(stored.map(s => s.id));
  return [...stored, ...pending.filter(p => !seen.has(p.id))].reduce(apply, start);
}

// New entries from the server join the list once, in order.
export function mergeStored(have: Stored[], incoming: Stored[]): Stored[] {
  const ids = new Set(have.map(s => s.id));
  const add = incoming.filter(s => !ids.has(s.id));
  return add.length ? [...have, ...add].sort((a, b) => a.seq.localeCompare(b.seq)) : have;
}

export { CODE_LENGTH, cleanCode, isCode, newCode, showCode } from './teamCode.ts';
