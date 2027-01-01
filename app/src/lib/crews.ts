// Seasonal crews (pruning, harvest) and the weekly register the law asks for.
// Lei n.º 13/2023, artigo 26.º: an employer or user company with 10 or more workers on a farm keeps a weekly register
// of the workers supplied by a temporary-work agency or a contracted service company, with each one's full
// identification and address, tax number (NIF), social security number (NISS) and phone, and shows it at once when
// the labour inspectorate (ACT) asks. This file only does the sums and checks; the people stay on the phone.
// The app does not take the NIF or NISS (Eren, 1 January 2027: they are private). The register keeps their columns
// empty, to be filled in from the payroll or the contractor's list when it is printed or handed over.
import { isoDayOffset } from './dates.ts';

export type CrewKind = 'agency' | 'contractor';
export type Crew = { id: string; company: string; kind: CrewKind; work: string };
export type Worker = { id: string; crewId: string; name: string; address: string; nif: string; niss: string; phone: string; left?: string };
// presence[day] = the workers on site that day.
export type Crews = { crews: Crew[]; workers: Worker[]; presence: Record<string, string[]>; ownStaff: number };

export const THRESHOLD = 10;

export const onlyDigits = (s: string) => s.replace(/\D/g, '');

// Portuguese tax number: 9 digits, the last a check digit (mod 11).
export function validNif(raw: string): boolean {
  const d = onlyDigits(raw);
  if (d.length !== 9 || raw.replace(/[\s.-]/g, '') !== d) return false;
  const sum = [...d.slice(0, 8)].reduce((s, c, i) => s + Number(c) * (9 - i), 0);
  const r = sum % 11;
  return Number(d[8]) === (r < 2 ? 0 : 11 - r);
}

// Portuguese social security number: 11 digits, the last a check digit on prime weights.
export function validNiss(raw: string): boolean {
  const d = onlyDigits(raw);
  if (d.length !== 11 || raw.replace(/[\s.-]/g, '') !== d) return false;
  const weights = [29, 23, 19, 17, 13, 11, 7, 5, 3, 2];
  const sum = weights.reduce((s, w, i) => s + w * Number(d[i]), 0);
  return Number(d[10]) === 9 - (sum % 10);
}

export const validPhone = (raw: string) => onlyDigits(raw).length >= 9;

export type Gap = 'name' | 'address' | 'nif' | 'niss' | 'phone';
export const GAP_NAMES: Record<Gap, string> = { name: 'Full name', address: 'Address', nif: 'Tax number (NIF)', niss: 'Social security number (NISS)', phone: 'Phone' };

// What is missing or does not check out for one person. An empty field is missing, never filled in.
export function gaps(w: Worker): Gap[] {
  const out: Gap[] = [];
  if (w.name.trim().split(/\s+/).length < 2) out.push('name');
  if (!w.address.trim()) out.push('address');
  if (!validPhone(w.phone)) out.push('phone');
  return out;
}

// The register's week runs Monday to Sunday.
export function weekOf(day: string): string[] {
  const dow = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
  const monday = isoDayOffset(day, -dow);
  return Array.from({ length: 7 }, (_, i) => isoDayOffset(monday, i));
}

export type Row = { worker: Worker; crew: Crew | undefined; days: string[]; gaps: Gap[] };

// Everyone supplied by an agency or contractor who was on site at least one day of the week.
export function register(c: Crews, week: string[]): Row[] {
  const rows: Row[] = [];
  for (const w of c.workers) {
    const days = week.filter(d => (c.presence[d] ?? []).includes(w.id));
    if (days.length) rows.push({ worker: w, crew: c.crews.find(k => k.id === w.crewId), days, gaps: gaps(w) });
  }
  return rows.sort((a, b) => (a.crew?.company ?? '').localeCompare(b.crew?.company ?? '') || a.worker.name.localeCompare(b.worker.name));
}

// The most people on site on any one day of the week, supplied and the farm's own, to compare with the threshold.
export function peakOnSite(c: Crews, week: string[]): number {
  return Math.max(0, ...week.map(d => (c.presence[d] ?? []).length)) + c.ownStaff;
}

export const needsRegister = (c: Crews, week: string[]) => peakOnSite(c, week) >= THRESHOLD;

// The same tax number twice is a typing mistake or the same person entered twice.
export function repeatedNif(c: Crews): Set<string> {
  const seen = new Map<string, number>();
  for (const w of c.workers) if (validNif(w.nif) && onlyDigits(w.nif) !== PLACEHOLDER_NIF) seen.set(onlyDigits(w.nif), (seen.get(onlyDigits(w.nif)) ?? 0) + 1);
  return new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
}

export function togglePresence(c: Crews, day: string, id: string, here: boolean): Crews {
  const now = new Set(c.presence[day] ?? []);
  if (here) now.add(id); else now.delete(id);
  return { ...c, presence: { ...c.presence, [day]: [...now] } };
}

export const stillHere = (w: Worker, day: string) => !w.left || w.left > day;

const csvCell = (s: string) => /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;

// For the inspector or the accountant: one line per person, with the days on site.
export function registerCsv(rows: Row[], week: string[], head: string[]): string {
  const lines = [head, ...rows.map(r => [
    r.worker.name, r.worker.address, '', '', r.worker.phone, r.crew?.company ?? '',
    ...week.map(d => (r.days.includes(d) ? 'X' : '')),
  ])];
  return lines.map(l => l.map(csvCell).join(';')).join('\r\n') + '\r\n';
}

// The public demo's crew: made-up people only. A phone with the farm's own data starts with no crew instead.
export function demoCrews(day: string): Crews {
  if ((globalThis as { __rotaFarm?: unknown; __rotaLive?: boolean }).__rotaFarm || (globalThis as { __rotaLive?: boolean }).__rotaLive) return { crews: [], workers: [], presence: {}, ownStaff: 0 };
  const crews: Crew[] = [
    { id: 'c1', company: 'Podas Exemplo, Lda.', kind: 'contractor', work: 'Pruning' },
    { id: 'c2', company: 'Trabalho Temporário Exemplo', kind: 'agency', work: 'Pruning' },
  ];
  const names = ['Ana Exemplo', 'Bruno Exemplo', 'Carla Exemplo', 'Diogo Exemplo', 'Elsa Exemplo', 'Filipe Exemplo', 'Gil Exemplo', 'Helena Exemplo', 'Igor Exemplo', 'Joana Exemplo'];
  const workers: Worker[] = names.map((name, i) => ({
    id: `w${i + 1}`, crewId: i < 7 ? 'c1' : 'c2', name, address: i === 4 ? '' : `Rua Exemplo ${i + 1}, Vila Exemplo`,
    nif: '', niss: '', phone: i === 8 ? '' : '900 000 000',
  }));
  const week = weekOf(day).filter(d => d <= day);
  const presence: Record<string, string[]> = {};
  for (const d of week) presence[d] = workers.filter((_, i) => d === day ? i !== 3 : true).map(w => w.id);
  return { crews, workers, presence, ownStaff: 2 };
}

// The placeholder tax number of the demo is the same for everyone on purpose; it is not a repeat.
export const PLACEHOLDER_NIF = '999999990';
