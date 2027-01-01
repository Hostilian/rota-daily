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
export function apply(state: State, e: Entry): State {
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
