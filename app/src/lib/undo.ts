// One tap moves a repair, a sample or a machine on, and a wrong tap must be as easy to take back.
import type { Action, State } from '../types.ts';
import { withLog } from './log.ts';

export const ONE_TAP: Action['type'][] = [
  'alert/ack', 'work/progress', 'work/goOn', 'work/decide', 'gap/ask', 'gap/answer', 'report/send', 'stock/delivery',
  'spray/finish', 'machine/fill', 'machine/serviced', 'repair/next', 'sample/next', 'sample/decide',
];

// before: the states to go back to, the latest first. Any other change ends the chance to undo.
export type Session = { state: State; before: State[] };
export type SessionAction = Action | { type: 'undo' } | { type: 'undo/forget' };

export function session({ state, before }: Session, action: SessionAction): Session {
  if (action.type === 'undo') return { state: before[0], before: before.slice(1) };
  if (action.type === 'undo/forget') return { state, before: [] };
  return { state: withLog(state, action), before: ONE_TAP.includes(action.type) ? [state, ...before] : [] };
}
