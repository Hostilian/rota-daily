// Soil and leaf samples. The number on the bag keeps its field from the walk to the lab's result, so no separate list has to match them.
import { daysBetween } from './works.ts';

export type SampleKind = 'Soil' | 'Leaves';
export type Sample = {
  id: string;
  kind: SampleKind;
  place: string;
  points: number; // places to walk to; what is picked there is mixed into one bag per depth
  bags: number[]; // the numbers written on the bags
  stage: number;
  movedOn: string; // YYYY-MM-DD, the day it reached this stage
  decision: string | null; // what the agronomist decided once the results were in
};

export type Value = { value: number; below?: boolean }; // below: the lab wrote "< value"
export type Reading = { name: string; unit: string; low: number; high: number; values: Value[] }; // one value per bag, range from the lab's own report
export type Level = 'low' | 'normal' | 'high' | 'not clear';

export const SAMPLE_STAGES = ['To collect', 'Collected, not sent yet', 'On the way to the lab', 'At the lab', 'Results are in'];
export const RESULTS = SAMPLE_STAGES.length - 1;
export const DEPTHS: Record<SampleKind, string[]> = { Soil: ['0 to 15 cm', '16 to 45 cm', '46 to 75 cm'], Leaves: [] };
export const UNSENT_DAYS = 3;
export const TRUCK_TONNES = 25;

export const isUnsent = (s: Sample, today: string): boolean => s.stage === 1 && daysBetween(s.movedOn, today) >= UNSENT_DAYS;
export const isUndecided = (s: Sample): boolean => s.stage === RESULTS && s.decision === null;

export function level(r: Reading, v: Value): Level {
  if (v.below) return v.value <= r.low ? 'low' : 'not clear';
  if (v.value < r.low) return 'low';
  return v.value > r.high ? 'high' : 'normal';
}

export const total = (perHa: number, hectares: number): number => Math.round(perHa * hectares * 10) / 10;
export const truckloads = (tonnes: number): number => Math.ceil(tonnes / TRUCK_TONNES);
