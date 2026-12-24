import { useEffect, useReducer, type ReactNode } from 'react';
import { seedState } from './data';
import { withLog } from './lib/log';
import { StoreContext } from './storeContext';
import type { State } from './types';

const KEY = 'rota-daily-demo-v10';

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(withLog, undefined, load);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);
  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>;
}

function load(): State {
  const saved = localStorage.getItem(KEY);
  return saved ? { ...seedState(), ...(JSON.parse(saved) as Partial<State>) } : seedState();
}
