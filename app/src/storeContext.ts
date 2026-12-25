import { createContext, useContext, type Dispatch } from 'react';
import type { SessionAction } from './lib/undo';
import type { State } from './types';

export const StoreContext = createContext<{ state: State; canUndo: boolean; dispatch: Dispatch<SessionAction> } | null>(null);

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
