// Water per irrigation system, planned against applied, in m3 per hectare.
export type WaterWeek = { weekStart: string; plan: number; applied: number };
export type WaterSystem = {
  id: string;
  name: string;
  weeks: WaterWeek[];
  seasonPlan: number;
  seasonApplied: number;
  nitrogen: { plan: number; applied: number } | null; // kg N per hectare, season so far; null when the report has none
};

// Why a week was off plan, told by a person. The meter shows the gap and never the reason.
// makeUp: will the missing water be given later? null when there was too much water.
export type GapAnswer = { reason: string; makeUp: boolean | null; authorId: string; date: string };
export type GapAnswers = Record<string, GapAnswer>; // by gapKey

export const GAP_REASONS = [
  'Pump or generator stopped',
  'Changed on purpose',
  'Mistake when setting the timer',
  'The water supply was off',
  'Leak or broken pipe',
  'The meter or the plan is wrong',
] as const;

export const MAKE_UP_TEXT = { true: 'The missing water will be made up', false: 'The missing water will not be made up' } as const;

// A demo rule, not an agronomic limit: a week this far from its plan is worth a look.
export const WATER_GAP_PCT = 15;

export const lastWeek = (s: WaterSystem): WaterWeek => s.weeks[s.weeks.length - 1];

export const gapKey = (s: WaterSystem, w: WaterWeek): string => `${s.id}|${w.weekStart}`;

export const gapPct = (w: WaterWeek): number => Math.round(((w.applied - w.plan) / w.plan) * 100);

const weekOffPlan = (w: WaterWeek): boolean => Math.abs(gapPct(w)) >= WATER_GAP_PCT;

export const isOffPlan = (s: WaterSystem): boolean => weekOffPlan(lastWeek(s));

// How many weeks in a row, counting back from the last one, the system has been off plan.
export function weeksOffPlan(s: WaterSystem): number {
  const onPlan = [...s.weeks].reverse().findIndex(w => !weekOffPlan(w));
  return onPlan === -1 ? s.weeks.length : onPlan;
}

// Off plan last week and nobody has said why.
export const isUnexplained = (s: WaterSystem, answers: GapAnswers): boolean => isOffPlan(s) && !answers[gapKey(s, lastWeek(s))];

// Positive: planned water not used yet. Negative: more applied than planned.
export const seasonLeft = (s: WaterSystem): number => s.seasonPlan - s.seasonApplied;
