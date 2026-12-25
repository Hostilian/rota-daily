import { useEffect, useReducer, type ReactNode } from 'react';
import { seedState } from './data';
import { session } from './lib/undo';
import { StoreContext } from './storeContext';
import type { State } from './types';

const KEY = 'rota-daily-demo-v10';

export function StoreProvider({ children }: { children: ReactNode }) {
  const [{ state, before }, dispatch] = useReducer(session, undefined, () => ({ state: load(), before: [] }));
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);
  return <StoreContext.Provider value={{ state, canUndo: before.length > 0, dispatch }}>{children}</StoreContext.Provider>;
}

function load(): State {
  const saved = localStorage.getItem(KEY);
  return saved ? { ...seedState(), ...(JSON.parse(saved) as Partial<State>) } : seedState();
}
