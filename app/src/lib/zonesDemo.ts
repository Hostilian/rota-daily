import { isoDayOffset, isoToday } from './dates.ts';

// DEMO · FAKE DATA. Invented zones and invented index values. No farm name, coordinates or real bands.
export const DEMO_ZONES: { id: string; name: string; value: number | null }[] = [
  { id: 'Z1', name: 'Demo zone A1', value: 0.41 },
  { id: 'Z2', name: 'Demo zone A2', value: 0.44 },
  { id: 'Z3', name: 'Demo zone B1', value: 0.52 },
  { id: 'Z4', name: 'Demo zone B2', value: null },
  { id: 'Z5', name: 'Demo zone C1', value: 0.55 },
  { id: 'Z6', name: 'Demo zone C2', value: 0.61 },
  { id: 'Z7', name: 'Demo zone C3', value: 0.49 },
];

// Invented satellite dates, relative to today so the demo never goes stale.
export function demoImageDates() {
  const today = isoToday();
  return { today, imageUsed: isoDayOffset(today, -3), lastUsable: isoDayOffset(today, -3) };
}
