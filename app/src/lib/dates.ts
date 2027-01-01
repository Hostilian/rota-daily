// The demo always plays the same invented day, in the irrigation season, so water, cover and tasks fit together
// whenever someone opens it. The clock starts at 14:30 and runs on, so the morning's entries are always in the past.
// It stops just before midnight: a page left open overnight still shows the same day.
export const DEMO_DAY = '2027-06-30';
const OPENED = Date.now();

// A phone in a team (with its own member key) is the real farm: it runs on the real clock and the real day.
let real = false;
export const setRealClock = (on: boolean) => { real = on; };
export const isRealClock = () => real;

export function demoNow(): Date {
  if (real) return new Date();
  const running = new Date(`${DEMO_DAY}T14:30:00`).getTime() + Date.now() - OPENED;
  return new Date(Math.min(running, new Date(`${DEMO_DAY}T23:59:00`).getTime()));
}

export const atTime = (clock: string): string => new Date(`${DEMO_DAY}T${clock}:00`).toISOString();

export const formatTime = (iso: string, locale: string): string => new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

// Local calendar day as YYYY-MM-DD (not UTC), so tasks match the phone's day.
export function isoToday(now: Date = demoNow()): string {
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function isoDayOffset(from: string, days: number): string {
  const d = new Date(`${from}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// "30 Jun" or, with the weekday, "Wednesday 30 June".
export function formatDay(iso: string, locale: string, long = false): string {
  const options: Intl.DateTimeFormatOptions = long ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' };
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, { ...options, timeZone: 'UTC' });
}
