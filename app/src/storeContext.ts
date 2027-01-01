import { createContext, useContext, type Dispatch } from 'react';
import type { SessionAction } from './lib/undo';
import type { State } from './types';

// Sharing between phones: off, or the team this phone is in and how the last sync went.
export type Sharing = {
  code: string | null;
  status: 'off' | 'syncing' | 'ok' | 'offline' | 'failed' | 'gone';
  lastOk: string | null;
  pending: number;
  join(code: string): boolean;
  create(): Promise<string>;
  leave(): void;
  syncNow(): Promise<void>;
};

export const StoreContext = createContext<{ state: State; canUndo: boolean; dispatch: Dispatch<SessionAction>; sharing: Sharing } | null>(null);

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
