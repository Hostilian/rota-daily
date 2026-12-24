// The demo always plays the same invented day, in the irrigation season, so water, cover and tasks fit together
// whenever someone opens it. Only the time of day is real.
export const DEMO_DAY = '2027-06-30';

export function demoNow(): Date {
  const now = new Date();
  const [year, month, day] = DEMO_DAY.split('-').map(Number);
  return new Date(year, month - 1, day, now.getHours(), now.getMinutes(), now.getSeconds());
}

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
