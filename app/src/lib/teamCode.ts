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

// A short invite to read out or type: 4 characters, good for 10 minutes and for one phone. It is swapped on the
// server for the long team code, which then stays on the phone. Guessing one is cut short by the server (see
// INVITE_LIMITS in syncServer.ts).
export const INVITE_LENGTH = 4;
export const INVITE_MINUTES = 10;
export function newInvite(random: (n: number) => Uint8Array = n => crypto.getRandomValues(new Uint8Array(n))): string {
  return [...random(INVITE_LENGTH)].map(b => ALPHABET[b % ALPHABET.length]).join('');
}
export const isInvite = (s: string): boolean => new RegExp(`^[${ALPHABET}]{${INVITE_LENGTH}}$`).test(s);

// Each phone in a team gets its own member key when it joins. The server keeps only a hash of it, with the person and
// role it was given, and checks every change against that (see roles.ts).
export const KEY_LENGTH = 24;
export const newKey = (random: (n: number) => Uint8Array = n => crypto.getRandomValues(new Uint8Array(n))): string =>
  [...random(KEY_LENGTH)].map(b => ALPHABET[b % ALPHABET.length]).join('');
export const isKey = (s: unknown): s is string => typeof s === 'string' && new RegExp(`^[${ALPHABET}]{${KEY_LENGTH}}$`).test(s);
