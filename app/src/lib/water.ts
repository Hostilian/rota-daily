// Water per irrigation system, planned against applied, in m3 per hectare.
export type WaterWeek = { weekStart: string; plan: number; applied: number };
export type WaterSystem = { id: string; name: string; weeks: WaterWeek[]; seasonPlan: number; seasonApplied: number; note: string };

// A demo rule, not an agronomic limit: a week this far from its plan is worth a look.
export const WATER_GAP_PCT = 15;

export const lastWeek = (s: WaterSystem): WaterWeek => s.weeks[s.weeks.length - 1];

export const gapPct = (w: WaterWeek): number => Math.round(((w.applied - w.plan) / w.plan) * 100);

export const isOffPlan = (s: WaterSystem): boolean => Math.abs(gapPct(lastWeek(s))) >= WATER_GAP_PCT;

// Positive: planned water not used yet. Negative: more applied than planned.
export const seasonLeft = (s: WaterSystem): number => s.seasonPlan - s.seasonApplied;
