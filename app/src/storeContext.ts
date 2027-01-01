import { createContext, useContext, type Dispatch } from 'react';
import type { SessionAction } from './lib/undo';
import type { Role, State } from './types';

// Sharing between phones: off, or the team this phone is in and how the last sync went.
export type Sharing = {
  code: string | null;
  status: 'off' | 'syncing' | 'ok' | 'offline' | 'failed' | 'gone';
  lastOk: string | null;
  pending: number;
  // Set once the phone joined with its own member key: who it belongs to is then fixed and the server checks it.
  role: Role | null;
  person: string | null;
  refused: number; // changes the server refused since the last sync, as not this person's to make
  headers: Record<string, string>;
  join(code: string): boolean;
  joinInvite(invite: string): Promise<'ok' | 'unknown' | 'busy' | 'offline'>;
  joinLink(code: string, secret: string, role: Role): Promise<'ok' | 'unknown' | 'busy' | 'offline'>;
  invite(who: { personId: string; role: Role }): Promise<{ code: string; expires: string }>;
  create(as?: { personId: string; role: Role }): Promise<string>;
  leave(): void;
  syncNow(): Promise<void>;
};

export const StoreContext = createContext<{ state: State; canUndo: boolean; dispatch: Dispatch<SessionAction>; sharing: Sharing } | null>(null);

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
