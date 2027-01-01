// What the phones and the server agree on, with nothing of the app's own logic, so the server stays small.
// An entry is one change a phone made; action is the app's change as it was dispatched. The server never reads it.
import type { Action } from '../types.ts'; // a type only: nothing of the app is bundled into the server

export type Entry = { id: string; at: string; by: string; action: Action };
// seq: the server's key for an entry, in order. Only entries the server has stored have one.
export type Stored = Entry & { seq: string };

// A team code is the only key to a team's list, so it is long and random. No 0/O or 1/I to misread.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 12;
export function newCode(random: (n: number) => Uint8Array = n => crypto.getRandomValues(new Uint8Array(n))): string {
  return [...random(CODE_LENGTH)].map(b => ALPHABET[b % ALPHABET.length]).join('');
}
export const cleanCode = (s: string): string => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const isCode = (s: string): boolean => new RegExp(`^[${ALPHABET}]{${CODE_LENGTH}}$`).test(s);
export const showCode = (c: string): string => c.replace(/(.{4})(?=.)/g, '$1-');
