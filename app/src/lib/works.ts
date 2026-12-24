// Jobs that last longer than a day. They stay on the list from week to week until they are finished.
export type Term = 'Short term' | 'Medium term' | 'Long term';
export const TERMS: Term[] = ['Short term', 'Medium term', 'Long term'];

export type Work = {
  id: string;
  text: string;
  term: Term;
  who: string; // the team or a contractor
  pct: number;
  movedOn: string; // YYYY-MM-DD, the last day the percentage changed
  waitingFor: string | null;
  ownerDecides: boolean; // true: it waits for the owner's yes
};

export const STUCK_DAYS = 14;

export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

export const isOpen = (w: Work): boolean => w.pct < 100;

export const isStuck = (w: Work, today: string): boolean => isOpen(w) && daysBetween(w.movedOn, today) >= STUCK_DAYS;
