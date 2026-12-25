// Machines and repairs. The hour meter is read once, at the pump, and the next service follows from it.
import { daysBetween } from './works.ts';

export type Machine = { id: string; name: string; hours: number; nextService: number; serviceEvery: number };
export type Fill = { id: string; machineId: string; litres: number; hours: number; date: string; perHour: number };
export type Repair = { id: string; text: string; place: string; reportedOn: string; stage: number };

// A repair is closed only when the invoice is in, because that is the step that gets forgotten.
export const REPAIR_STAGES = ['Reported', 'Company booked', 'Fixed, invoice missing', 'Closed'];
export const SERVICE_SOON_HOURS = 50;
export const UNBOOKED_DAYS = 3;

export const hoursLeft = (m: Machine): number => m.nextService - m.hours;
export const isServiceLate = (m: Machine): boolean => hoursLeft(m) < 0;
export const isServiceSoon = (m: Machine): boolean => !isServiceLate(m) && hoursLeft(m) <= SERVICE_SOON_HOURS;

export const isRepairOpen = (r: Repair): boolean => r.stage < REPAIR_STAGES.length - 1;
export const isUnbooked = (r: Repair, today: string): boolean => r.stage === 0 && daysBetween(r.reportedOn, today) >= UNBOOKED_DAYS;

// A meter cannot run faster than the clock: at most 24 hours for each day since the last fill.
export function isMeterPossible(m: Machine, fills: Fill[], today: string, hours: number): boolean {
  const last = fills.find(f => f.machineId === m.id)!;
  return hours > m.hours && hours <= m.hours + 24 * (daysBetween(last.date, today) + 1);
}

export function fillUp(m: Machine, litres: number, hours: number): number {
  if (!(litres > 0) || !(hours > m.hours)) throw new Error(`The meter must be above ${m.hours}`);
  return Math.round((litres / (hours - m.hours)) * 10) / 10;
}
